"""Game-server health checks + automatic failover."""
import socket
import threading
import time

from . import alerts

FAIL_THRESHOLD = 3
CHECK_INTERVAL = 30


def tcp_check(ip, port, timeout=3.0):
    """Return (online, latency_ms)."""
    started = time.time()
    try:
        with socket.create_connection((ip, int(port)), timeout=timeout):
            return True, round((time.time() - started) * 1000, 1)
    except OSError:
        return False, None


def udp_check(ip, port, payload=b"\xfe\x01", timeout=2.0):
    """Best-effort UDP probe (e.g. Minecraft legacy ping byte).
    Many UDP game servers ignore unknown payloads, so a timeout here is
    treated as 'unknown', not proof of being offline — callers combine it
    with TCP where possible."""
    started = time.time()
    family = socket.AF_INET6 if ":" in ip else socket.AF_INET
    sock = socket.socket(family, socket.SOCK_DGRAM)
    sock.settimeout(timeout)
    try:
        sock.sendto(payload, (ip, int(port)))
        sock.recvfrom(2048)
        return True, round((time.time() - started) * 1000, 1)
    except OSError:
        return False, None
    finally:
        sock.close()


def check_server(db, server):
    """Run one health check, update status/history, apply failover. Returns row."""
    # FiveM answers HTTP on its port; Minecraft Java is TCP; generic: TCP.
    online, latency = tcp_check(server["ip"], server["port"])
    if not online and server["game_type"] in ("generic",):
        online, latency = udp_check(server["ip"], server["port"])

    status = "online" if online else "offline"
    fail_count = 0 if online else (server.get("fail_count") or 0) + 1
    current_ip = server.get("current_ip") or server["ip"]

    # Failover: primary down repeatedly and a backup exists.
    if (not online and fail_count >= FAIL_THRESHOLD
            and server.get("backup_ip") and current_ip != server["backup_ip"]):
        _point_dns(db, server, server["backup_ip"])
        current_ip = server["backup_ip"]
        db.audit(None, "game.failover",
                 f"{server['name']}: {server['ip']} -> {server['backup_ip']}")
        alerts.send_alert(
            db, "game_failover",
            f"GiksDNS: game server '{server['name']}' failed over "
            f"{server['ip']} -> {server['backup_ip']}",
            {"server": server["name"], "ip": server["ip"],
             "backup_ip": server["backup_ip"]})
    # Revert when the primary recovers.
    elif (online and server.get("auto_revert")
            and server.get("backup_ip") and current_ip == server["backup_ip"]):
        _point_dns(db, server, server["ip"])
        current_ip = server["ip"]
        db.audit(None, "game.failback", f"{server['name']}: back to {server['ip']}")

    db.execute(
        "UPDATE game_servers SET status=?, latency_ms=?, last_check=?,"
        " fail_count=?, current_ip=? WHERE id=?",
        (status, latency, time.time(), fail_count, current_ip, server["id"]))
    db.execute(
        "INSERT INTO health_history(game_id,ts,status,latency_ms) VALUES(?,?,?,?)",
        (server["id"], time.time(), status, latency))
    return db.query_one("SELECT * FROM game_servers WHERE id=?", (server["id"],))


def _point_dns(db, server, ip):
    if not server.get("zone_id") or not server.get("hostname"):
        return
    db.execute(
        "UPDATE records SET content=? WHERE zone_id=? AND name=? AND type='A'",
        (ip, server["zone_id"], server["hostname"]))


def sync_game_dns(db, server):
    """Create/update A (+SRV for Minecraft) records for a game server."""
    if not server.get("zone_id") or not server.get("hostname"):
        return
    zone_id, host = server["zone_id"], server["hostname"]
    existing = db.query_one(
        "SELECT id FROM records WHERE zone_id=? AND name=? AND type='A'",
        (zone_id, host))
    ip = server.get("current_ip") or server["ip"]
    if existing:
        db.execute("UPDATE records SET content=? WHERE id=?", (ip, existing["id"]))
    else:
        db.execute(
            "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
            " VALUES(?,?,'A',?,300,?)", (zone_id, host, ip, time.time()))
    if server["game_type"] == "minecraft":
        zone = db.query_one("SELECT name FROM zones WHERE id=?", (zone_id,))
        target = server["hostname"] if server["hostname"] == "@" else \
            f"{server['hostname']}.{zone['name']}"
        srv_name = "_minecraft._tcp" if host == "@" else f"_minecraft._tcp.{host}"
        existing_srv = db.query_one(
            "SELECT id FROM records WHERE zone_id=? AND name=? AND type='SRV'",
            (zone_id, srv_name))
        if existing_srv:
            db.execute(
                "UPDATE records SET content=?, port=?, priority=0, weight=5 WHERE id=?",
                (target, server["port"], existing_srv["id"]))
        else:
            db.execute(
                "INSERT INTO records(zone_id,name,type,content,ttl,priority,weight,port,created_at)"
                " VALUES(?,?,'SRV',?,300,0,5,?,?)",
                (zone_id, srv_name, target, server["port"], time.time()))


class HealthMonitor(threading.Thread):
    def __init__(self, db, interval=CHECK_INTERVAL):
        super().__init__(daemon=True)
        self.db = db
        self.interval = interval
        self._stop_event = threading.Event()

    def stop(self):
        self._stop_event.set()

    def run(self):
        while not self._stop_event.wait(self.interval):
            try:
                for server in self.db.query("SELECT * FROM game_servers"):
                    check_server(self.db, server)
            except Exception:
                pass  # monitor must survive transient DB/network errors
