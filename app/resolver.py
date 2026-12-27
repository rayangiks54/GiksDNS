"""Recursive resolver helpers: cache, blocklist, upstream forwarding."""
import ipaddress
import socket
import struct
import threading
import time

from . import dns_wire

# Small built-in starter lists. Users extend them via custom allow/deny lists.
ADS_DOMAINS = {
    "doubleclick.net", "googlesyndication.com", "googleadservices.com",
    "adservice.google.com", "ads.yahoo.com", "adnxs.com", "adsrvr.org",
    "scorecardresearch.com", "moatads.com", "outbrain.com", "taboola.com",
    "criteo.com", "smartadserver.com", "advertising.com", "adform.net",
}
MALWARE_DOMAINS = {
    "malware.testing.google.test", "testsafebrowsing.appspot.com",
    "phishing.example", "malware.example",
}


def _matches(domain, domain_set):
    domain = domain.rstrip(".").lower()
    parts = domain.split(".")
    for i in range(len(parts) - 1):
        if ".".join(parts[i:]) in domain_set:
            return True
    return domain in domain_set


class DNSCache:
    def __init__(self, max_entries=5000):
        self._data = {}
        self._lock = threading.Lock()
        self.max_entries = max_entries
        self.hits = 0
        self.misses = 0

    def get(self, qname, qtype):
        key = (qname.lower(), qtype.upper())
        with self._lock:
            entry = self._data.get(key)
            if entry and entry[0] > time.time():
                self.hits += 1
                return entry[1]
            if entry:
                del self._data[key]
            self.misses += 1
            return None

    def put(self, qname, qtype, packet, ttl):
        if ttl is None or ttl <= 0:
            return
        ttl = min(ttl, 3600)
        with self._lock:
            if len(self._data) >= self.max_entries:
                # Drop oldest-expiring entries.
                for key in sorted(self._data, key=lambda k: self._data[k][0])[:500]:
                    del self._data[key]
            self._data[(qname.lower(), qtype.upper())] = (time.time() + ttl, packet)

    def hit_rate(self):
        total = self.hits + self.misses
        return round(100.0 * self.hits / total, 1) if total else 0.0


class Resolver:
    """Forwarding resolver with cache + blocklist. Used by the DNS engine."""

    def __init__(self, db):
        self.db = db
        self.cache = DNSCache()

    # -- policy --------------------------------------------------------------
    def allowed_networks(self):
        raw = self.db.get_setting("allowed_cidrs", "")
        networks = []
        for part in raw.split(","):
            part = part.strip()
            if not part:
                continue
            try:
                networks.append(ipaddress.ip_network(part, strict=False))
            except ValueError:
                continue
        return networks

    def client_allowed(self, client_ip):
        try:
            ip = ipaddress.ip_address(client_ip)
        except ValueError:
            return False
        return any(ip in net for net in self.allowed_networks() if ip.version == net.version)

    def profile_for_client(self, client_ip):
        """Per-CIDR profile override, else the General/default profile."""
        try:
            ip = ipaddress.ip_address(client_ip)
        except ValueError:
            ip = None
        if ip is not None:
            for rule in self.db.query(
                    "SELECT rc.cidr, p.* FROM resolver_clients rc"
                    " JOIN profiles p ON p.id = rc.profile_id"):
                try:
                    net = ipaddress.ip_network(rule["cidr"], strict=False)
                except ValueError:
                    continue
                if ip.version == net.version and ip in net:
                    return rule
        profile = self.db.query_one("SELECT * FROM profiles WHERE name='General'")
        if profile is None:
            profile = self.db.query_one("SELECT * FROM profiles ORDER BY id LIMIT 1")
        return profile or {
            "name": "default", "upstreams": self.db.get_setting("upstreams", "1.1.1.1"),
            "block_ads": 0, "block_malware": 1,
        }

    def is_blocked(self, qname, profile):
        if self.db.get_setting("blocklist_enabled", "1") != "1":
            return False
        custom = self.db.query("SELECT domain,list_type FROM blocklist_custom")
        allow = {r["domain"] for r in custom if r["list_type"] == "allow"}
        deny = {r["domain"] for r in custom if r["list_type"] == "deny"}
        if _matches(qname, allow):
            return False
        if _matches(qname, deny):
            return True
        if profile.get("block_ads") and _matches(qname, ADS_DOMAINS):
            return True
        if profile.get("block_malware") and _matches(qname, MALWARE_DOMAINS):
            return True
        return False

    # -- forwarding ----------------------------------------------------------
    def forward(self, packet, upstreams, timeout=3.0):
        """Send packet to first responding upstream; return response bytes or None."""
        for upstream in upstreams:
            upstream = upstream.strip()
            if not upstream:
                continue
            family = socket.AF_INET6 if ":" in upstream else socket.AF_INET
            sock = socket.socket(family, socket.SOCK_DGRAM)
            sock.settimeout(timeout)
            try:
                sock.sendto(packet, (upstream, 53))
                data, _ = sock.recvfrom(4096)
                if len(data) >= 2 and data[:2] == packet[:2]:
                    return data
            except OSError:
                continue
            finally:
                sock.close()
        return None

    def resolve_wire(self, query, client_ip):
        """Return (response_bytes, result_label, blocked, cache_hit) or None if refused."""
        if not query.questions:
            return dns_wire.build_response(query, dns_wire.RCODE_FORMERR, []), "FORMERR", 0, 0
        q = query.questions[0]
        if not self.client_allowed(client_ip):
            return dns_wire.build_response(query, dns_wire.RCODE_REFUSED, []), "REFUSED", 0, 0

        profile = self.profile_for_client(client_ip)
        if self.is_blocked(q.name, profile):
            if self.db.get_setting("block_response", "nxdomain") == "zero" and q.qtype in ("A", "AAAA"):
                content = "0.0.0.0" if q.qtype == "A" else "::"
                record = {"type": q.qtype, "content": content, "ttl": 60}
                return (dns_wire.build_response(query, 0, [(q.name, record)]),
                        "BLOCKED", 1, 0)
            return (dns_wire.build_response(query, dns_wire.RCODE_NXDOMAIN, []),
                    "BLOCKED", 1, 0)

        cached = self.cache.get(q.name, q.qtype)
        if cached is not None:
            # Patch transaction ID to the client's.
            patched = struct.pack(">H", query.txid) + cached[2:]
            return patched, "CACHE", 0, 1

        upstreams = (profile.get("upstreams") or self.db.get_setting("upstreams", "1.1.1.1")).split(",")
        response = self.forward(query.raw, upstreams)
        if response is None:
            return (dns_wire.build_response(query, dns_wire.RCODE_SERVFAIL, []),
                    "SERVFAIL", 0, 0)
        try:
            rcode, _an, min_ttl, _answers = dns_wire.parse_response_meta(response)
            if rcode == 0:
                self.cache.put(q.name, q.qtype, response, min_ttl)
            label = dns_wire.RCODE_NAMES.get(rcode, str(rcode))
        except dns_wire.DNSFormatError:
            label = "UPSTREAM"
        return response, label, 0, 0
