"""v0.2.0 backend: public resolver, anti-abuse, DoT/DoH, blocklist, API."""
import http.client
import json
import os
import shutil
import socket
import sqlite3
import ssl
import struct
import subprocess
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import auth, dns_wire
from app.api import App, serve
from app.db import OLD_PRIVATE_CIDRS, Database
from app.dns_server import DNSEngine, DoTServer, find_dot_cert
from app.resolver import RateLimiter, Resolver, parse_blocklist_text


def make_db():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    return Database(tmp.name)


def nxdomain_packet(query_packet):
    q = dns_wire.parse_query(query_packet)
    return dns_wire.build_response(q, dns_wire.RCODE_NXDOMAIN, [])


def a_packet(query_packet, ip="192.0.2.1", ttl=60):
    q = dns_wire.parse_query(query_packet)
    return dns_wire.build_response(
        q, 0, [(q.questions[0].name, {"type": "A", "content": ip, "ttl": ttl})])


class TestMigration(unittest.TestCase):
    def test_fresh_install_is_public(self):
        db = make_db()
        self.assertEqual(db.get_setting("allowed_cidrs"), "0.0.0.0/0,::/0")
        self.assertEqual(db.get_setting("doh_public"), "1")
        self.assertEqual(db.get_setting("dot_enabled"), "1")
        self.assertEqual(db.get_setting("rate_limit_qps"), "50")

    def _old_db(self, allowed):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        conn = sqlite3.connect(tmp.name)
        conn.execute("CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        conn.execute("INSERT INTO settings VALUES('allowed_cidrs',?)", (allowed,))
        # v0.1.x query_log without protocol column
        conn.execute(
            "CREATE TABLE query_log (id INTEGER PRIMARY KEY AUTOINCREMENT,"
            " ts REAL NOT NULL, client_ip TEXT, qname TEXT, qtype TEXT,"
            " result TEXT, latency_ms REAL, blocked INTEGER NOT NULL DEFAULT 0,"
            " cache_hit INTEGER NOT NULL DEFAULT 0)")
        conn.execute(
            "CREATE TABLE resolver_clients (id INTEGER PRIMARY KEY AUTOINCREMENT,"
            " cidr TEXT UNIQUE NOT NULL, profile_id INTEGER)")
        conn.commit()
        conn.close()
        return Database(tmp.name)

    def test_old_default_migrates_to_public_once(self):
        db = self._old_db(OLD_PRIVATE_CIDRS)
        self.assertEqual(db.get_setting("allowed_cidrs"), "0.0.0.0/0,::/0")
        self.assertEqual(db.get_setting("doh_public"), "1")
        # columns added by migration
        cols = {r[1] for r in db.conn().execute("PRAGMA table_info(query_log)")}
        self.assertIn("protocol", cols)
        cols = {r[1] for r in db.conn().execute("PRAGMA table_info(resolver_clients)")}
        self.assertTrue({"name", "enabled", "rate_limit_qps", "note"} <= cols)
        # later admin change is respected (flag prevents re-migration)
        db.set_setting("allowed_cidrs", "10.0.0.0/8")
        db.init_schema()
        self.assertEqual(db.get_setting("allowed_cidrs"), "10.0.0.0/8")

    def test_customised_cidrs_respected(self):
        db = self._old_db("192.168.0.0/16")
        self.assertEqual(db.get_setting("allowed_cidrs"), "192.168.0.0/16")


class TestAntiAbuse(unittest.TestCase):
    def setUp(self):
        self.db = make_db()
        self.engine = DNSEngine(self.db)

    def test_any_refused(self):
        packet = dns_wire.build_query_packet("example.org", "ANY", txid=1)
        # build_query_packet maps ANY via TYPE_CODES
        response = self.engine.handle(packet, "203.0.113.5", "udp")
        rcode, count, _t, _a = dns_wire.parse_response_meta(response)
        self.assertEqual(rcode, dns_wire.RCODE_REFUSED)
        self.assertEqual(count, 0)

    def test_rate_limiter_bucket(self):
        limiter = RateLimiter()
        allowed = sum(1 for _ in range(20) if limiter.allow("1.2.3.4", 1, 5))
        self.assertEqual(allowed, 5)
        self.assertTrue(limiter.allow("5.6.7.8", 1, 5))  # other IP unaffected

    def test_engine_rate_limit_and_protocol_log(self):
        self.db.set_setting("rate_limit_qps", "1")
        self.db.set_setting("rate_limit_burst", "2")
        zone_id = self.db.execute(
            "INSERT INTO zones(name,created_at) VALUES('example.com',?)", (time.time(),))
        self.db.execute(
            "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
            " VALUES(?, '@','A','192.0.2.1',300,?)", (zone_id, time.time()))
        results = []
        for _ in range(4):
            packet = dns_wire.build_query_packet("example.com", "A", txid=9)
            response = self.engine.handle(packet, "203.0.113.7", "dot")
            results.append(dns_wire.parse_response_meta(response)[0])
        self.assertEqual(results[:2], [0, 0])
        self.assertEqual(results[2:], [dns_wire.RCODE_REFUSED] * 2)
        self.assertGreaterEqual(self.engine.resolver.rate_limited, 2)
        rows = self.db.query("SELECT protocol,result FROM query_log ORDER BY id")
        self.assertTrue(all(r["protocol"] == "dot" for r in rows))
        self.assertEqual(rows[-1]["result"], "RATE_LIMITED")

    def test_udp_truncation(self):
        zone_id = self.db.execute(
            "INSERT INTO zones(name,created_at) VALUES('big.example',?)", (time.time(),))
        for i in range(60):
            self.db.execute(
                "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
                " VALUES(?, '@','TXT',?,300,?)",
                (zone_id, f"record-{i}-" + "x" * 100, time.time()))
        packet = dns_wire.build_query_packet("big.example", "TXT", txid=3)
        response = self.engine.handle(packet, "203.0.113.8", "udp")
        self.assertLessEqual(len(response), 1232)
        flags = struct.unpack(">H", response[2:4])[0]
        self.assertTrue(flags & 0x0200)  # TC bit
        # TCP is not truncated
        response_tcp = self.engine.handle(packet, "203.0.113.8", "tcp")
        self.assertGreater(len(response_tcp), 1232)

    def test_disabled_client_refused(self):
        self.db.execute(
            "INSERT INTO resolver_clients(cidr,enabled,name) VALUES('203.0.113.0/24',0,'bad')")
        packet = dns_wire.build_query_packet("example.org", "A", txid=4)
        response = self.engine.handle(packet, "203.0.113.9", "udp")
        self.assertEqual(dns_wire.parse_response_meta(response)[0],
                         dns_wire.RCODE_REFUSED)


class TestResolverUpgrades(unittest.TestCase):
    def setUp(self):
        self.db = make_db()
        self.resolver = Resolver(self.db)

    def _resolve(self, name="example.org"):
        packet = dns_wire.build_query_packet(name, "A", txid=0x1111)
        query = dns_wire.parse_query(packet)
        return self.resolver.resolve_wire(query, "203.0.113.10")

    def test_negative_caching(self):
        calls = []

        def fake_forward(packet, upstreams, timeout=2.5, query=None):
            calls.append(1)
            return nxdomain_packet(packet)

        self.resolver.forward = fake_forward
        _r, label, _b, hit = self._resolve("nope.example.org")
        self.assertEqual((label, hit), ("NXDOMAIN", 0))
        _r, label, _b, hit = self._resolve("nope.example.org")
        self.assertEqual((label, hit), ("CACHE", 1))
        self.assertEqual(len(calls), 1)

    def test_serve_stale(self):
        self.resolver.forward = lambda p, u, timeout=2.5, query=None: a_packet(p, ttl=30)
        _r, label, _b, _h = self._resolve()
        self.assertEqual(label, "NOERROR")
        # expire the entry, then make upstreams fail
        key = next(iter(self.resolver.cache._data))
        expiry, packet, stored = self.resolver.cache._data[key]
        self.resolver.cache._data[key] = (time.time() - 10, packet, stored)
        self.resolver.forward = lambda p, u, timeout=2.5, query=None: None
        response, label, _b, hit = self._resolve()
        self.assertEqual((label, hit), ("STALE", 1))
        self.assertEqual(dns_wire.parse_response_meta(response)[3][0]["content"],
                         "192.0.2.1")

    def test_blocklist_parser(self):
        text = """# comment
0.0.0.0 ads.example.com
127.0.0.1 tracker.example.net alias.example.net
plain.example.org
||adblock.example.com^
not a domain!!
0.0.0.0 localhost
"""
        domains = parse_blocklist_text(text)
        self.assertEqual(domains, {"ads.example.com", "tracker.example.net",
                                   "alias.example.net", "plain.example.org",
                                   "adblock.example.com"})

    def test_blocklist_refresh_and_blocking(self):
        result = self.resolver.refresh_blocklist(
            fetch=lambda url: "0.0.0.0 ads.remote.example\n")
        self.assertTrue(result["updated"])
        self.assertEqual(result["count"], 1)
        profile = {"block_ads": 0, "block_malware": 1}
        self.assertTrue(self.resolver.is_blocked("x.ads.remote.example", profile))
        # failed refresh keeps old list, reports error
        def boom(url):
            raise OSError("network down")
        result = self.resolver.refresh_blocklist(fetch=boom)
        self.assertFalse(result["updated"])
        self.assertTrue(result["errors"])
        self.assertEqual(result["count"], 1)


class TestDoT(unittest.TestCase):
    def test_find_cert_in_caddy_layout(self):
        with tempfile.TemporaryDirectory() as tmp:
            cert_dir = os.path.join(
                tmp, "caddy", "certificates", "acme-v02.api.letsencrypt.org-directory",
                "panel.example.com")
            os.makedirs(cert_dir)
            for name in ("panel.example.com.crt", "panel.example.com.key"):
                with open(os.path.join(cert_dir, name), "w") as fh:
                    fh.write("x")
            found = find_dot_cert("panel.example.com", base_dir=tmp)
            self.assertIsNotNone(found)
            self.assertTrue(found[0].endswith(".crt"))
            self.assertIsNone(find_dot_cert("other.example.com", base_dir=tmp))

    @unittest.skipUnless(shutil.which("openssl"), "openssl needed for test cert")
    def test_dot_query_roundtrip(self):
        db = make_db()
        zone_id = db.execute(
            "INSERT INTO zones(name,created_at) VALUES('example.com',?)", (time.time(),))
        db.execute(
            "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
            " VALUES(?, '@','A','192.0.2.77',300,?)", (zone_id, time.time()))
        engine = DNSEngine(db)
        with tempfile.TemporaryDirectory() as tmp:
            cert = os.path.join(tmp, "cert.pem")
            key = os.path.join(tmp, "key.pem")
            subprocess.run(
                ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-keyout", key,
                 "-out", cert, "-days", "1", "-nodes", "-subj", "/CN=localhost"],
                check=True, capture_output=True)
            os.environ["GIKSDNS_TLS_CERT"] = cert
            os.environ["GIKSDNS_TLS_KEY"] = key
            try:
                server = DoTServer(engine, "127.0.0.1", 0, retry_seconds=1).start()
                try:
                    for _ in range(50):
                        if server.running and server.port:
                            break
                        time.sleep(0.1)
                    self.assertTrue(server.running)
                    context = ssl.create_default_context()
                    context.check_hostname = False
                    context.verify_mode = ssl.CERT_NONE
                    packet = dns_wire.build_query_packet("example.com", "A", txid=0x2222)
                    with socket.create_connection(("127.0.0.1", server.port), timeout=5) as raw:
                        with context.wrap_socket(raw, server_hostname="localhost") as tls:
                            tls.sendall(struct.pack(">H", len(packet)) + packet)
                            header = tls.recv(2)
                            length = struct.unpack(">H", header)[0]
                            data = b""
                            while len(data) < length:
                                data += tls.recv(length - len(data))
                    rcode, _c, _t, answers = dns_wire.parse_response_meta(data)
                    self.assertEqual(rcode, 0)
                    self.assertEqual(answers[0]["content"], "192.0.2.77")
                    rows = db.query("SELECT protocol FROM query_log")
                    self.assertEqual(rows[-1]["protocol"], "dot")
                finally:
                    server.stop()
            finally:
                del os.environ["GIKSDNS_TLS_CERT"]
                del os.environ["GIKSDNS_TLS_KEY"]


class TestApiV020(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = make_db()
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin", time.time()))
        zone_id = cls.db.execute(
            "INSERT INTO zones(name,created_at) VALUES('example.com',?)", (time.time(),))
        cls.db.execute(
            "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
            " VALUES(?, '@','A','192.0.2.55',300,?)", (zone_id, time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "test-secret", static_dir)
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def call(self, method, path, body=None, cookie=None, csrf=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        hdrs = {"Content-Type": "application/json"}
        if cookie:
            hdrs["Cookie"] = cookie
        if csrf:
            hdrs["X-CSRF-Token"] = csrf
        hdrs.update(headers or {})
        conn.request(method, path,
                     json.dumps(body) if body is not None else None, hdrs)
        resp = conn.getresponse()
        raw = resp.read()
        conn.close()
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            data = raw.decode("utf-8", "replace")
        return resp.status, data, resp.getheader("Set-Cookie")

    def login(self):
        status, data, set_cookie = self.call(
            "POST", "/api/v1/auth/login",
            {"username": "admin", "password": "admin-password"})
        self.assertEqual(status, 200, data)
        return set_cookie.split(";")[0], data["csrf_token"]

    def test_public_doh_without_auth(self):
        status, data, _ = self.call(
            "GET", "/dns-query?name=example.com&type=A",
            headers={"Accept": "application/dns-json"})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["Answer"][0]["data"], "192.0.2.55")
        rows = self.db.query(
            "SELECT protocol FROM query_log WHERE qname='example.com'")
        self.assertTrue(any(r["protocol"] == "doh" for r in rows))

    def test_doh_private_when_disabled(self):
        cookie, csrf = self.login()
        status, _s, _ = self.call("PUT", "/api/v1/settings",
                                  {"doh_public": False}, cookie, csrf)
        self.assertEqual(status, 200)
        try:
            status, _d, _ = self.call(
                "GET", "/dns-query?name=example.com&type=A",
                headers={"Accept": "application/dns-json"})
            self.assertEqual(status, 401)
        finally:
            self.call("PUT", "/api/v1/settings", {"doh_public": True}, cookie, csrf)

    def test_analytics_system_metrics(self):
        # generate at least one logged query (test order is alphabetical)
        packet = dns_wire.build_query_packet("example.com", "A", txid=5)
        self.app.engine.handle(packet, "203.0.113.20", "udp")
        cookie, _csrf = self.login()
        status, analytics, _ = self.call(
            "GET", "/api/v1/analytics?hours=24", cookie=cookie)
        self.assertEqual(status, 200, analytics)
        for key in ("totals", "by_protocol", "by_result", "by_qtype",
                    "top_domains", "top_clients", "hourly", "latency"):
            self.assertIn(key, analytics)
        self.assertGreaterEqual(analytics["totals"]["queries"], 1)

        status, system, _ = self.call("GET", "/api/v1/system", cookie=cookie)
        self.assertEqual(status, 200, system)
        for key in ("version", "uptime_s", "public_ip", "panel_domain",
                    "doh_url", "dot_host", "dns_port", "dot_enabled",
                    "doh_public", "public_resolver", "cache", "upstreams",
                    "rate_limited", "blocklist"):
            self.assertIn(key, system)
        self.assertTrue(system["public_resolver"])

        status, metrics, _ = self.call("GET", "/metrics", cookie=cookie)
        self.assertEqual(status, 200)
        self.assertIn("giksdns_queries_total", metrics)
        status, _m, _ = self.call("GET", "/metrics")
        self.assertEqual(status, 401)

        status, dash, _ = self.call("GET", "/api/v1/dashboard", cookie=cookie)
        self.assertEqual(status, 200)
        self.assertIn("analytics", dash)
        self.assertIn("public_resolver", dash["system"])
        self.assertIn("uptime_seconds", dash["system"])  # old key kept

    def test_upstreams_test_endpoint(self):
        cookie, csrf = self.login()
        # 192.0.2.1 is TEST-NET: no answer expected, but shape must be right.
        self.app.engine.resolver.test_upstreams = (
            lambda ips, timeout=3.0: [{"ip": ip, "ok": True, "latency_ms": 1.5}
                                      for ip in ips])
        status, data, _ = self.call(
            "POST", "/api/v1/upstreams/test",
            {"upstreams": ["1.1.1.1", "8.8.8.8"]}, cookie, csrf)
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["results"]), 2)
        self.assertTrue(data["results"][0]["ok"])

    def test_resolver_client_fields(self):
        cookie, csrf = self.login()
        status, client, _ = self.call(
            "POST", "/api/v1/resolver-clients",
            {"cidr": "198.51.100.0/24", "name": "friend", "enabled": True,
             "rate_limit_qps": 5, "note": "gaming"}, cookie, csrf)
        self.assertEqual(status, 201, client)
        self.assertEqual(client["name"], "friend")
        self.assertEqual(client["rate_limit_qps"], 5)
        status, updated, _ = self.call(
            "PUT", f"/api/v1/resolver-clients/{client['id']}",
            {"enabled": False}, cookie, csrf)
        self.assertEqual(status, 200, updated)
        self.assertEqual(updated["enabled"], 0)

    def test_frontend_contract(self):
        cookie, csrf = self.login()
        # unknown settings keys survive a save
        self.db.set_setting("custom_legacy_key", "keep-me")
        status, settings, _ = self.call(
            "PUT", "/api/v1/settings",
            {"public_resolver": True, "doh_public": True, "dot_enabled": True,
             "allowed_cidrs": "0.0.0.0/0,::/0", "upstreams": "1.1.1.1,8.8.8.8",
             "blocklist_urls": "https://example.com/hosts",
             "rate_limit_qps": 50, "rate_limit_burst": 100,
             "block_response": "nxdomain", "log_retention": 20000,
             "cache_enabled": True, "cache_max_entries": 7000,
             "cache_min_ttl": None, "cache_max_ttl": None},
            cookie, csrf)
        self.assertEqual(status, 200, settings)
        self.assertTrue(settings["public_resolver"])
        self.assertEqual(settings["cache_max_entries"], 7000)
        self.assertEqual(settings["custom_legacy_key"], "keep-me")
        # public off -> private fallback; back on -> public again
        status, settings, _ = self.call(
            "PUT", "/api/v1/settings", {"public_resolver": False}, cookie, csrf)
        self.assertFalse(settings["public_resolver"])
        status, settings, _ = self.call(
            "PUT", "/api/v1/settings", {"public_resolver": True}, cookie, csrf)
        self.assertTrue(settings["public_resolver"])
        # resolver-client edit with null optional fields
        status, client, _ = self.call(
            "POST", "/api/v1/resolver-clients",
            {"name": None, "cidr": "192.0.2.0/24", "profile_id": None,
             "rate_limit_qps": None, "note": None, "enabled": True},
            cookie, csrf)
        self.assertEqual(status, 201, client)
        status, updated, _ = self.call(
            "PUT", f"/api/v1/resolver-clients/{client['id']}",
            {"name": "edited", "cidr": "192.0.2.0/24", "profile_id": None,
             "rate_limit_qps": None, "note": None, "enabled": True},
            cookie, csrf)
        self.assertEqual(status, 200, updated)
        self.assertEqual(updated["name"], "edited")
        self.assertIsNone(updated["rate_limit_qps"])
        # blocklist refresh shape {count, remote_count}
        self.app.engine.resolver.refresh_blocklist = (
            lambda fetch=None: {"count": 42, "errors": [], "updated": True})
        status, data, _ = self.call(
            "POST", "/api/v1/blocklist/refresh", {}, cookie, csrf)
        self.assertEqual(status, 200, data)
        self.assertEqual(data["count"], 42)
        self.assertEqual(data["remote_count"], 42)

    def test_settings_roundtrip(self):
        cookie, csrf = self.login()
        status, settings, _ = self.call(
            "PUT", "/api/v1/settings",
            {"rate_limit_qps": 25, "cache_size": 9000, "dot_enabled": True},
            cookie, csrf)
        self.assertEqual(status, 200, settings)
        self.assertEqual(settings["rate_limit_qps"], 25)
        self.assertEqual(settings["cache_size"], 9000)
        self.assertIn("blocklist_urls", settings)


if __name__ == "__main__":
    unittest.main()
