"""Authoritative DNS engine + UDP/TCP servers.

Answer order: local zones first (authoritative), otherwise the recursive
resolver (only for allowed client CIDRs; never an open resolver by default).
"""
import socket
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
        return {"type": "SOA", "content": zone["name"], "ttl": 3600,
                "priority": 2026010100 + zone["id"], "_zone": zone["name"]}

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
        wildcard_used = False
        if not records_here and rel != "@":
            # Wildcard: *.parent
            parent = rel.split(".", 1)[1] if "." in rel else "@"
            wildcard = "*" if parent == "@" else f"*.{parent}"
            records_here = self._records(zone["id"], wildcard)
            wildcard_used = bool(records_here)

        if not records_here:
            return (dns_wire.build_response(query, dns_wire.RCODE_NXDOMAIN, [], soa),
                    "NXDOMAIN")

        # CNAME handling (chase target inside local zones).
        cname = [r for r in records_here if r["type"] == "CNAME"]
        if cname and qtype != "CNAME":
            answers = [(q.name, cname[0])]
            target = cname[0]["content"].rstrip(".").lower()
            for _ in range(8):  # chase loop guard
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
    def handle(self, packet, client_ip):
        """Return response bytes, or None to drop. Never raises."""
        started = time.time()
        qname, qtype, result, blocked, cache_hit = "", "", "FORMERR", 0, 0
        try:
            query = dns_wire.parse_query(packet)
            if not query.questions:
                response = dns_wire.build_response(query, dns_wire.RCODE_FORMERR, [])
            else:
                q = query.questions[0]
                qname, qtype = q.name, q.qtype
                zone = self.find_zone(qname)
                if zone:
                    response, result = self.authoritative_answer(query, zone)
                else:
                    response, result, blocked, cache_hit = self.resolver.resolve_wire(
                        query, client_ip)
        except dns_wire.DNSFormatError:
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
        latency = round((time.time() - started) * 1000, 2)
        if qname:
            self.db.log_query(client_ip, qname, qtype, result, latency, blocked, cache_hit)
        return response


class DNSServer:
    def __init__(self, engine, host="0.0.0.0", port=53):
        self.engine = engine
        self.host = host
        self.port = port
        self._stop = threading.Event()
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
                packet, addr = self.udp_sock.recvfrom(4096)
            except socket.timeout:
                continue
            except OSError:
                break
            threading.Thread(target=self._handle_udp, args=(packet, addr),
                             daemon=True).start()

    def _handle_udp(self, packet, addr):
        try:
            response = self.engine.handle(packet, addr[0])
            if response:
                self.udp_sock.sendto(response, addr)
        except OSError:
            pass

    def _tcp_loop(self):
        while not self._stop.is_set():
            try:
                conn, addr = self.tcp_sock.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            threading.Thread(target=self._handle_tcp, args=(conn, addr),
                             daemon=True).start()

    def _handle_tcp(self, conn, addr):
        try:
            conn.settimeout(5)
            while not self._stop.is_set():
                header = self._recv_exact(conn, 2)
                if not header:
                    break
                length = struct.unpack(">H", header)[0]
                packet = self._recv_exact(conn, length)
                if not packet:
                    break
                response = self.engine.handle(packet, addr[0])
                if response:
                    conn.sendall(struct.pack(">H", len(response)) + response)
        except OSError:
            pass
        finally:
            try:
                conn.close()
            except OSError:
                pass

    @staticmethod
    def _recv_exact(conn, count):
        data = b""
        while len(data) < count:
            chunk = conn.recv(count - len(data))
            if not chunk:
                return None
            data += chunk
        return data
