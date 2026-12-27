"""Authoritative DNS engine + UDP/TCP/DoT servers.

Answer order: local zones first (authoritative), otherwise the recursive
resolver. Since v0.2.0 the server is a public DNS server by default
(allowed_cidrs=0.0.0.0/0,::/0) with anti-abuse controls: per-IP rate
limiting, ANY refusal and UDP response truncation.
"""
import glob
import os
import socket
import ssl
import struct
import threading
import time

from . import dns_wire
from .resolver import Resolver


class DNSEngine:
    def __init__(self, db):
        self.db = db
        self.resolver = Resolver(db)

    # -- zone lookup ---------------------------------------------------------
    def find_zone(self, qname):
        qname = qname.rstrip(".").lower()
        zones = self.db.query("SELECT * FROM zones")
        best = None
        for zone in zones:
            name = zone["name"]
            if qname == name or qname.endswith("." + name):
                if best is None or len(name) > len(best["name"]):
                    best = zone
        return best

    def _records(self, zone_id, name, rtype=None):
        if rtype:
            return self.db.query(
                "SELECT * FROM records WHERE zone_id=? AND name=? AND type=?",
                (zone_id, name, rtype))
        return self.db.query(
            "SELECT * FROM records WHERE zone_id=? AND name=?", (zone_id, name))

    def _soa_record(self, zone):
        serial = zone.get("serial") or (2026010100 + zone["id"])
        return {"type": "SOA", "content": zone["name"], "ttl": 300,
                "priority": int(serial), "_zone": zone["name"]}

    def _relative_name(self, zone, qname):
        if qname == zone["name"]:
            return "@"
        return qname[: -(len(zone["name"]) + 1)]

    def authoritative_answer(self, query, zone):
        q = query.questions[0]
        rel = self._relative_name(zone, q.name)
        qtype = q.qtype.upper()
        soa = [(zone["name"], self._soa_record(zone))]

        # Apex SOA / NS are synthesized when not explicitly stored.
        if rel == "@" and qtype == "SOA":
            return dns_wire.build_response(query, 0, soa), "NOERROR"
        if rel == "@" and qtype == "NS":
            stored = self._records(zone["id"], "@", "NS")
            if not stored:
                stored = [{"type": "NS", "content": f"ns1.{zone['name']}", "ttl": 3600}]
            return dns_wire.build_response(
                query, 0, [(q.name, r) for r in stored]), "NOERROR"

        records_here = self._records(zone["id"], rel)
        if not records_here and rel != "@":
            # Empty non-terminal: descendants exist -> NODATA, and a
            # wildcard must NOT match it (RFC 4592).
            descendant = self.db.query_one(
                "SELECT id FROM records WHERE zone_id=? AND name LIKE ?"
                " ESCAPE '\\' LIMIT 1",
                (zone["id"], "%." + rel.replace("\\", "\\\\")
                 .replace("%", "\\%").replace("_", "\\_")))
            if descendant:
                return (dns_wire.build_response(query, 0, [], soa), "NODATA")
            # Wildcard via closest encloser: try *.parent, *.grandparent,
            # ... *.@ (a.b.example.com matches *.example.com).
            labels = rel.split(".")
            for i in range(1, len(labels)):
                parent = ".".join(labels[i:])
                wildcard = f"*.{parent}"
                records_here = self._records(zone["id"], wildcard)
                if records_here:
                    break
            else:
                records_here = self._records(zone["id"], "*")

        if not records_here:
            if rel == "@":
                # Apex always exists (SOA/NS synthesized): NODATA.
                return (dns_wire.build_response(query, 0, [], soa), "NODATA")
            return (dns_wire.build_response(query, dns_wire.RCODE_NXDOMAIN, [], soa),
                    "NXDOMAIN")

        # CNAME handling (chase target inside local zones).
        cname = [r for r in records_here if r["type"] == "CNAME"]
        if cname and qtype != "CNAME":
            answers = [(q.name, cname[0])]
            target = cname[0]["content"].rstrip(".").lower()
            visited = {q.name}
            for _ in range(8):  # chase loop guard
                if target in visited:
                    break  # CNAME loop: return chain up to the repeat
                visited.add(target)
                target_zone = self.find_zone(target)
                if not target_zone:
                    break
                t_rel = self._relative_name(target_zone, target)
                t_records = self._records(target_zone["id"], t_rel, qtype)
                if t_records:
                    answers += [(target, r) for r in t_records]
                    break
                t_cname = self._records(target_zone["id"], t_rel, "CNAME")
                if not t_cname:
                    break
                answers.append((target, t_cname[0]))
                target = t_cname[0]["content"].rstrip(".").lower()
            return dns_wire.build_response(query, 0, answers), "NOERROR"

        matching = [r for r in records_here if r["type"] == qtype]
        if matching:
            return dns_wire.build_response(
                query, 0, [(q.name, r) for r in matching]), "NOERROR"

        # Name exists, type does not: NODATA.
        return dns_wire.build_response(query, 0, [], soa), "NODATA"

    # -- main entry ----------------------------------------------------------
    def handle(self, packet, client_ip, protocol="udp"):
        """Return response bytes, or None to drop. Never raises."""
        started = time.time()
        qname, qtype, result, blocked, cache_hit = "", "", "FORMERR", 0, 0
        query = None
        try:
            query = dns_wire.parse_query(packet)
            if query.opcode != 0:
                response = dns_wire.build_response(query, 4, [])  # NOTIMP
                result = "NOTIMP"
            elif len(query.questions) != 1:
                response = dns_wire.build_response(
                    query, dns_wire.RCODE_FORMERR, [])
                result = "FORMERR"
            elif query.edns_version > 0:
                response = dns_wire.build_response(query, 16, [])  # BADVERS
                result = "BADVERS"
            else:
                q = query.questions[0]
                qname, qtype = q.name, q.qtype
                if q.qclass != dns_wire.CLASS_IN:
                    response = dns_wire.build_response(
                        query, dns_wire.RCODE_REFUSED, [])
                    result = "REFUSED"
                elif qtype.upper() == "ANY":
                    if not self.resolver.check_rate(client_ip):
                        return None  # drop: no reply, no log row (flood guard)
                    # ANY is the classic amplification vector: minimal refusal.
                    response = dns_wire.build_response(
                        query, dns_wire.RCODE_REFUSED, [])
                    result = "REFUSED"
                elif not self.resolver.check_rate(client_ip):
                    response = dns_wire.build_response(
                        query, dns_wire.RCODE_REFUSED, [])
                    result = "RATE_LIMITED"
                else:
                    zone = self.find_zone(qname)
                    if zone:
                        response, result = self.authoritative_answer(query, zone)
                    else:
                        response, result, blocked, cache_hit = \
                            self.resolver.resolve_wire(query, client_ip, protocol)
        except dns_wire.DNSFormatError:
            # Flood guard: malformed packets also consume rate budget;
            # over budget they are dropped silently (no reply/log row).
            try:
                if not self.resolver.check_rate(client_ip):
                    return None
            except Exception:
                pass
            # Best effort FORMERR if we can read a txid, else drop.
            if len(packet) >= 2:
                txid = struct.unpack(">H", packet[:2])[0]
                response = struct.pack(">HHHHHH", txid, 0x8000 | dns_wire.RCODE_FORMERR,
                                       0, 0, 0, 0)
            else:
                return None
        except Exception:
            if len(packet) >= 2:
                txid = struct.unpack(">H", packet[:2])[0]
                response = struct.pack(">HHHHHH", txid, 0x8000 | dns_wire.RCODE_SERVFAIL,
                                       0, 0, 0, 0)
                result = "SERVFAIL"
            else:
                return None
        if protocol == "udp" and response:
            # Amplification guard: cap UDP size (respect EDNS, default 1232).
            limit = 512
            if query is not None and query.edns_bufsize:
                limit = max(512, min(query.edns_bufsize, 1232))
            response = dns_wire.truncate_udp(response, limit)
        latency = round((time.time() - started) * 1000, 2)
        # Log EVERY handled query exactly once -- including rate-limited,
        # ANY/whitelist refusals, blocked, FORMERR (no question / parse
        # error) and SERVFAIL -- so the live log faithfully shows
        # blocked vs refused vs normal. qname/qtype stay empty when the
        # packet carried no readable question. (Packets too short to
        # answer are dropped above and never reach here.)
        try:
            self.db.log_query(client_ip, qname, qtype, result, latency,
                              blocked, cache_hit, protocol)
        except Exception:
            pass
        return response


class DNSServer:
    def __init__(self, engine, host="0.0.0.0", port=53):
        self.engine = engine
        self.host = host
        self.port = port
        self._stop = threading.Event()
        self._workers = threading.BoundedSemaphore(256)
        self._tcp_workers = threading.BoundedSemaphore(128)
        self.udp_sock = None
        self.tcp_sock = None
        self.threads = []

    def start(self):
        family = socket.AF_INET6 if ":" in self.host else socket.AF_INET
        self.udp_sock = socket.socket(family, socket.SOCK_DGRAM)
        self.udp_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.udp_sock.bind((self.host, self.port))
        self.udp_sock.settimeout(0.5)
        self.port = self.udp_sock.getsockname()[1]

        self.tcp_sock = socket.socket(family, socket.SOCK_STREAM)
        self.tcp_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.tcp_sock.bind((self.host, self.port))
        self.tcp_sock.listen(64)
        self.tcp_sock.settimeout(0.5)

        for target in (self._udp_loop, self._tcp_loop):
            thread = threading.Thread(target=target, daemon=True)
            thread.start()
            self.threads.append(thread)
        return self

    def stop(self):
        self._stop.set()
        for sock in (self.udp_sock, self.tcp_sock):
            if sock:
                try:
                    sock.close()
                except OSError:
                    pass

    def _udp_loop(self):
        while not self._stop.is_set():
            try:
                packet, addr = self.udp_sock.recvfrom(65535)
            except socket.timeout:
                continue
            except OSError:
                break
            if not self._workers.acquire(blocking=False):
                continue  # overloaded: drop rather than spawn unbounded threads
            try:
                threading.Thread(target=self._handle_udp, args=(packet, addr),
                                 daemon=True).start()
            except RuntimeError:
                self._workers.release()

    def _handle_udp(self, packet, addr):
        try:
            response = self.engine.handle(packet, addr[0], "udp")
            if response:
                self.udp_sock.sendto(response, addr)
        except OSError:
            pass
        finally:
            self._workers.release()

    def _tcp_loop(self):
        while not self._stop.is_set():
            try:
                conn, addr = self.tcp_sock.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            if not self._tcp_workers.acquire(blocking=False):
                conn.close()
                continue
            try:
                threading.Thread(target=self._handle_tcp, args=(conn, addr),
                                 daemon=True).start()
            except RuntimeError:
                self._tcp_workers.release()
                conn.close()

    def _handle_tcp(self, conn, addr):
        try:
            conn.settimeout(5)
            deadline = time.monotonic() + 30  # total connection budget
            while not self._stop.is_set() and time.monotonic() < deadline:
                header = self._recv_exact(conn, 2, deadline)
                if not header:
                    break
                length = struct.unpack(">H", header)[0]
                if length == 0:
                    break
                packet = self._recv_exact(conn, length, deadline)
                if not packet:
                    break
                response = self.engine.handle(packet, addr[0], "tcp")
                if response:
                    if len(response) > 65535:
                        response = dns_wire.truncate_udp(response, 65535)
                    conn.sendall(struct.pack(">H", len(response)) + response)
        except (OSError, struct.error):
            pass
        finally:
            self._tcp_workers.release()
            try:
                conn.close()
            except OSError:
                pass

    @staticmethod
    def _recv_exact(conn, count, deadline=None):
        data = b""
        while len(data) < count:
            if deadline is not None:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    return None
                try:
                    conn.settimeout(min(5.0, remaining))
                except OSError:
                    return None
            chunk = conn.recv(count - len(data))
            if not chunk:
                return None
            data += chunk
        return data


def find_dot_cert(panel_domain=None, base_dir=None):
    """Locate a TLS cert/key for DoT. Returns (cert_path, key_path) or None.

    Explicit env GIKSDNS_TLS_CERT/GIKSDNS_TLS_KEY wins; otherwise Caddy's
    storage is searched: <base>/caddy/certificates/**/<panel_domain>/*.crt
    with a sibling .key (base defaults to /caddy-data, the read-only mount
    of the caddy-data volume in docker-compose.yml).
    """
    cert = os.environ.get("GIKSDNS_TLS_CERT", "")
    key = os.environ.get("GIKSDNS_TLS_KEY", "")
    if cert and key and os.path.isfile(cert) and os.path.isfile(key):
        return cert, key
    domain = (panel_domain or os.environ.get("GIKSDNS_PANEL_DOMAIN")
              or os.environ.get("PANEL_DOMAIN") or "").strip().lower()
    if not domain:
        return None
    base = base_dir or os.environ.get("GIKSDNS_CADDY_DATA_DIR", "/caddy-data")
    pattern = os.path.join(base, "caddy", "certificates", "**", domain, "*.crt")
    for cert_path in sorted(glob.glob(pattern, recursive=True)):
        key_path = cert_path[:-4] + ".key"
        if os.path.isfile(key_path):
            return cert_path, key_path
    return None


class DoTServer:
    """DNS-over-TLS (RFC 7858) on port 853.

    The certificate is the one Caddy obtained for the panel domain. If it
    does not exist yet (first boot, ACME still running) the server retries
    in the background and starts listening as soon as it appears; it also
    reloads when the certificate file changes (renewal). Never crashes the
    process.
    """

    def __init__(self, engine, host="0.0.0.0", port=853, panel_domain=None,
                 retry_seconds=30):
        self.engine = engine
        self.host = host
        self.port = port
        self.panel_domain = panel_domain
        self.retry_seconds = retry_seconds
        self.running = False
        self._stop = threading.Event()
        self._workers = threading.BoundedSemaphore(128)
        self._sock = None
        self._thread = None

    def start(self):
        self._thread = threading.Thread(target=self._serve_forever,
                                        daemon=True, name="dot-server")
        self._thread.start()
        return self

    def stop(self):
        self._stop.set()
        if self._sock:
            try:
                self._sock.close()
            except OSError:
                pass

    def _enabled(self):
        try:
            return self.engine.db.get_setting("dot_enabled", "1") == "1"
        except Exception:
            return True

    def _serve_forever(self):
        while not self._stop.is_set():
            if not self._enabled():
                self.running = False
                self._stop.wait(self.retry_seconds)
                continue
            found = find_dot_cert(self.panel_domain)
            if not found:
                self.running = False
                self._stop.wait(self.retry_seconds)
                continue
            cert_path, key_path = found
            try:
                context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
                context.minimum_version = ssl.TLSVersion.TLSv1_2
                context.load_cert_chain(cert_path, key_path)
                family = socket.AF_INET6 if ":" in self.host else socket.AF_INET
                sock = socket.socket(family, socket.SOCK_STREAM)
                sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                sock.bind((self.host, self.port))
                sock.listen(64)
                sock.settimeout(2)
            except Exception as err:
                print(f"[GiksDNS] DoT not started yet ({err}); retrying.")
                self.running = False
                self._stop.wait(self.retry_seconds)
                continue
            self._sock = sock
            self.port = sock.getsockname()[1]
            self.running = True
            print(f"[GiksDNS] DNS-over-TLS listening on {self.host}:{self.port}")
            try:
                cert_mtime = os.path.getmtime(cert_path)
            except OSError:
                cert_mtime = None
            try:
                while not self._stop.is_set() and self._enabled():
                    # Reload on certificate renewal.
                    try:
                        if cert_mtime and os.path.getmtime(cert_path) != cert_mtime:
                            break
                    except OSError:
                        break
                    try:
                        conn, addr = sock.accept()
                    except socket.timeout:
                        continue
                    except OSError:
                        break
                    if not self._workers.acquire(blocking=False):
                        conn.close()
                        continue
                    try:
                        threading.Thread(target=self._handle,
                                         args=(context, conn, addr),
                                         daemon=True).start()
                    except RuntimeError:
                        self._workers.release()
                        conn.close()
            finally:
                self.running = False
                try:
                    sock.close()
                except OSError:
                    pass
                self._sock = None

    def _handle(self, context, conn, addr):
        try:
            conn.settimeout(10)  # handshake budget
            with context.wrap_socket(conn, server_side=True) as tls:
                tls.settimeout(120)  # long-lived DoT connections (RFC 7858)
                while not self._stop.is_set():
                    deadline = time.monotonic() + 120
                    header = DNSServer._recv_exact(tls, 2, deadline)
                    if not header:
                        break
                    length = struct.unpack(">H", header)[0]
                    if length == 0:
                        break
                    packet = DNSServer._recv_exact(
                        tls, length, time.monotonic() + 10)
                    if not packet:
                        break
                    response = self.engine.handle(packet, addr[0], "dot")
                    if response:
                        if len(response) > 65535:
                            response = dns_wire.truncate_udp(response, 65535)
                        tls.sendall(struct.pack(">H", len(response)) + response)
        except (OSError, ssl.SSLError, struct.error):
            pass
        finally:
            self._workers.release()
