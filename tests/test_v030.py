"""v0.3.0 backend: subscribers/portal, whitelist, SmartDNS, SNI relay."""
import http.client
import json
import os
import socket
import struct
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import auth, dns_wire
from app.api import App, serve
from app.db import Database
from app.dns_server import DNSEngine
from app.sni_proxy import SNIProxy, parse_client_hello_sni, parse_http_host

PUBLIC_IP = "203.0.113.10"


def make_db():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    return Database(tmp.name)


def a_packet(query_packet, ip="192.0.2.1", ttl=60):
    q = dns_wire.parse_query(query_packet)
    return dns_wire.build_response(
        q, 0, [(q.questions[0].name, {"type": "A", "content": ip, "ttl": ttl})])


def add_subscriber(db, username="ali", ip=None, max_ips=3, enabled=1,
                   expires_at=None):
    sub_id = db.execute(
        "INSERT INTO subscribers(username,password_hash,name,enabled,expires_at,"
        "max_ips,created_at) VALUES(?,?,?,?,?,?,?)",
        (username, auth.hash_password("subscriber-password"), username,
         enabled, expires_at, max_ips, time.time()))
    if ip:
        db.execute(
            "INSERT INTO subscriber_ips(subscriber_id,ip,created_at,last_seen)"
            " VALUES(?,?,?,?)", (sub_id, ip, time.time(), time.time()))
    return sub_id


def client_hello(sni=None):
    extensions = b""
    if sni:
        name = sni.encode()
        server_name = struct.pack(">H", len(name) + 3) + b"\x00" \
            + struct.pack(">H", len(name)) + name
        extensions = struct.pack(">HH", 0, len(server_name)) + server_name
    body = (b"\x03\x03" + b"\x00" * 32 + b"\x00"
            + struct.pack(">H", 2) + b"\x13\x01"
            + b"\x01\x00"
            + struct.pack(">H", len(extensions)) + extensions)
    handshake = b"\x01" + len(body).to_bytes(3, "big") + body
    return b"\x16\x03\x01" + struct.pack(">H", len(handshake)) + handshake


class SmartDnsBase(unittest.TestCase):
    def setUp(self):
        self._old_public = os.environ.get("GIKSDNS_PUBLIC_IP")
        os.environ["GIKSDNS_PUBLIC_IP"] = PUBLIC_IP
        self.db = make_db()
        self.engine = DNSEngine(self.db)
        self.engine.resolver.forward = lambda packet, ups, timeout=2.5, query=None: \
            a_packet(packet, "192.0.2.1")
        zone_id = self.db.execute(
            "INSERT INTO zones(name,created_at) VALUES('example.com',?)",
            (time.time(),))
        self.db.execute(
            "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
            " VALUES(?, '@','A','192.0.2.55',300,?)", (zone_id, time.time()))

    def tearDown(self):
        if self._old_public is None:
            os.environ.pop("GIKSDNS_PUBLIC_IP", None)
        else:
            os.environ["GIKSDNS_PUBLIC_IP"] = self._old_public

    def query(self, name, qtype, client_ip):
        packet = dns_wire.build_query_packet(name, qtype, txid=7)
        response = self.engine.handle(packet, client_ip, "udp")
        return dns_wire.parse_response_meta(response)


class TestWhitelistAndSmart(SmartDnsBase):
    def test_smart_answer_only_for_registered(self):
        add_subscriber(self.db, ip="198.51.100.9")
        rcode, count, ttl, answers = self.query(
            "api.openai.com", "A", "198.51.100.9")
        self.assertEqual((rcode, count), (0, 1))
        self.assertEqual(answers[0]["content"], PUBLIC_IP)
        self.assertEqual(ttl, 60)
        # AAAA -> NODATA so clients use the smart A answer.
        rcode, count, _ttl, _a = self.query(
            "api.openai.com", "AAAA", "198.51.100.9")
        self.assertEqual((rcode, count), (0, 0))
        # Unregistered client in public mode: ordinary upstream answer.
        _rcode, _count, _ttl, answers = self.query(
            "api.openai.com", "A", "198.51.100.10")
        self.assertEqual(answers[0]["content"], "192.0.2.1")
        # Non-smart domain for registered client: ordinary answer.
        _rcode, _count, _ttl, answers = self.query(
            "example.org", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], "192.0.2.1")

    def test_category_toggle_and_custom_domain(self):
        add_subscriber(self.db, ip="198.51.100.9")
        self.db.set_setting("smart_cat_ai", "0")
        _r, _c, _t, answers = self.query("api.openai.com", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], "192.0.2.1")
        self.db.execute(
            "INSERT INTO smart_domains(domain,enabled) VALUES('example.org',1)")
        self.engine.resolver.smart.invalidate_custom()
        _r, _c, _t, answers = self.query("www.example.org", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], PUBLIC_IP)

    def test_downloads_gate(self):
        add_subscriber(self.db, ip="198.51.100.9")
        # Downloads category + gate both off by default.
        _r, _c, _t, answers = self.query(
            "cdn.steamcontent.com", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], "192.0.2.1")
        # Gate on but category still off.
        self.db.set_setting("downloads_via_proxy", "1")
        _r, _c, _t, answers = self.query(
            "cdn.steamcontent.com", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], "192.0.2.1")
        # Both on -> smart. Overlapping gaming parent cannot bypass gate:
        self.db.set_setting("smart_cat_downloads", "1")
        _r, _c, _t, answers = self.query(
            "download.epicgames.com", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], PUBLIC_IP)
        self.db.set_setting("downloads_via_proxy", "0")
        _r, _c, _t, answers = self.query(
            "download.epicgames.com", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], "192.0.2.1")

    def test_whitelist_mode(self):
        add_subscriber(self.db, ip="198.51.100.9")
        self.db.set_setting("access_mode", "whitelist")
        rcode, count, _t, _a = self.query("example.org", "A", "198.51.100.10")
        self.assertEqual(rcode, dns_wire.RCODE_REFUSED)
        self.assertEqual(count, 0)
        row = self.db.query_one(
            "SELECT result FROM query_log ORDER BY id DESC LIMIT 1")
        self.assertEqual(row["result"], "WHITELIST_REFUSED")
        # Registered subscriber resolves (and gets smart answers).
        _r, _c, _t, answers = self.query("api.openai.com", "A", "198.51.100.9")
        self.assertEqual(answers[0]["content"], PUBLIC_IP)
        # Authoritative zones still answer everyone.
        _r, _c, _t, answers = self.query("example.com", "A", "198.51.100.10")
        self.assertEqual(answers[0]["content"], "192.0.2.55")
        # Expired subscriber is refused.
        add_subscriber(self.db, username="expired", ip="198.51.100.11",
                       expires_at=time.time() - 10)
        rcode, _c, _t, _a = self.query("example.org", "A", "198.51.100.11")
        self.assertEqual(rcode, dns_wire.RCODE_REFUSED)


class TestSniParsing(unittest.TestCase):
    def test_parse_client_hello(self):
        hello = client_hello("api.openai.com")
        self.assertEqual(parse_client_hello_sni(hello), ("ok", "api.openai.com"))
        self.assertEqual(parse_client_hello_sni(hello[:20])[0], "incomplete")
        self.assertEqual(parse_client_hello_sni(client_hello())[0], "no_sni")
        self.assertEqual(parse_client_hello_sni(b"GET / HTTP/1.1\r\n\r\n")[0],
                         "invalid")

    def test_parse_http_host(self):
        self.assertEqual(
            parse_http_host(b"GET / HTTP/1.1\r\nHost: Example.COM:8080\r\n\r\n"),
            ("ok", "example.com"))
        self.assertEqual(parse_http_host(b"GET / HTTP/1.1\r\n")[0], "incomplete")
        self.assertEqual(
            parse_http_host(b"GET / HTTP/1.0\r\n\r\n")[0], "no_host")


class FakeServer:
    """One-shot TCP server capturing bytes and replying."""

    def __init__(self, reply=b"OK-RESPONSE", read_bytes=None):
        self.reply = reply
        self.read_bytes = read_bytes
        self.received = b""
        self.sock = socket.socket()
        self.sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.sock.bind(("127.0.0.1", 0))
        self.sock.listen(5)
        self.port = self.sock.getsockname()[1]
        self.thread = threading.Thread(target=self._run, daemon=True)
        self.thread.start()

    def _run(self):
        try:
            conn, _addr = self.sock.accept()
            conn.settimeout(5)
            while True:
                chunk = conn.recv(65536)
                if not chunk:
                    break
                self.received += chunk
                if self.read_bytes and len(self.received) >= self.read_bytes:
                    break
                if b"\r\n\r\n" in self.received and self.read_bytes is None:
                    break
            if self.reply:
                conn.sendall(self.reply)
            conn.close()
        except OSError:
            pass
        finally:
            self.sock.close()


class TestSniRelay(SmartDnsBase):
    def make_proxy(self, origin_port, caddy_port):
        proxy = SNIProxy(
            self.db, resolver=self.engine.resolver,
            panel_domain="panel.example.com", caddy_host="127.0.0.1",
            caddy_https_port=caddy_port, caddy_http_port=caddy_port,
            host="127.0.0.1", https_port=0, http_port=0,
            origin_https_port=origin_port, origin_http_port=origin_port,
            origin_resolver=lambda domain: "127.0.0.1")
        proxy.start()
        self.addCleanup(proxy.stop)
        return proxy

    def exchange(self, port, payload):
        with socket.create_connection(("127.0.0.1", port), timeout=5) as conn:
            conn.sendall(payload)
            conn.shutdown(socket.SHUT_WR)
            data = b""
            conn.settimeout(5)
            while True:
                chunk = conn.recv(65536)
                if not chunk:
                    break
                data += chunk
            return data

    def test_smart_sni_relayed_to_origin(self):
        hello = client_hello("api.openai.com")
        origin = FakeServer(b"ORIGIN-TLS", read_bytes=len(hello))
        caddy = FakeServer(b"CADDY")
        proxy = self.make_proxy(origin.port, caddy.port)
        data = self.exchange(proxy.https_port, hello)
        self.assertEqual(data, b"ORIGIN-TLS")
        origin.thread.join(5)
        self.assertEqual(origin.received, hello)  # opaque, untouched
        row = None
        for _ in range(50):  # relay log is written as the handler finishes
            row = self.db.query_one(
                "SELECT * FROM sni_log ORDER BY id DESC LIMIT 1")
            if row:
                break
            time.sleep(0.1)
        self.assertEqual(row["domain"], "api.openai.com")
        self.assertEqual(row["result"], "relayed")
        self.assertGreater(row["bytes_down"], 0)

    def test_panel_sni_forwarded_to_caddy_with_proxy_line(self):
        hello = client_hello("panel.example.com")
        origin = FakeServer(b"ORIGIN")
        caddy = FakeServer(b"PANEL", read_bytes=len(hello) + 30)
        proxy = self.make_proxy(origin.port, caddy.port)
        data = self.exchange(proxy.https_port, hello)
        self.assertEqual(data, b"PANEL")
        caddy.thread.join(5)
        self.assertTrue(caddy.received.startswith(b"PROXY TCP4 127.0.0.1 "))
        self.assertTrue(caddy.received.endswith(hello))

    def test_unauthorized_sni_closed(self):
        origin = FakeServer(b"ORIGIN")
        caddy = FakeServer(b"CADDY")
        proxy = self.make_proxy(origin.port, caddy.port)
        proxy.smart.is_authorized_client = lambda ip: False
        data = self.exchange(proxy.https_port, client_hello("api.openai.com"))
        self.assertEqual(data, b"")

    def test_http_host_relay_and_403(self):
        request = b"GET / HTTP/1.1\r\nHost: api.openai.com\r\n\r\n"
        origin = FakeServer(b"HTTP-ORIGIN")
        caddy = FakeServer(b"CADDY")
        proxy = self.make_proxy(origin.port, caddy.port)
        self.assertEqual(self.exchange(proxy.http_port, request), b"HTTP-ORIGIN")
        # Panel host (ACME HTTP-01 shape) goes to Caddy with PROXY line.
        caddy2 = FakeServer(b"ACME-OK")
        proxy.caddy_http_port = caddy2.port
        acme = (b"GET /.well-known/acme-challenge/x HTTP/1.1\r\n"
                b"Host: panel.example.com\r\n\r\n")
        self.assertEqual(self.exchange(proxy.http_port, acme), b"ACME-OK")
        caddy2.thread.join(5)
        self.assertTrue(caddy2.received.startswith(b"PROXY TCP4 "))
        # Unauthorized smart host -> 403.
        proxy.smart.is_authorized_client = lambda ip: False
        data = self.exchange(proxy.http_port, request)
        self.assertIn(b"403", data)


class TestApiV030(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._old_public = os.environ.get("GIKSDNS_PUBLIC_IP")
        os.environ["GIKSDNS_PUBLIC_IP"] = PUBLIC_IP
        cls.db = make_db()
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin", time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "test-secret", static_dir)
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        if cls._old_public is None:
            os.environ.pop("GIKSDNS_PUBLIC_IP", None)
        else:
            os.environ["GIKSDNS_PUBLIC_IP"] = cls._old_public

    def call(self, method, path, body=None, cookie=None, csrf=None,
             headers=None):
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

    def admin(self):
        status, data, set_cookie = self.call(
            "POST", "/api/v1/auth/login",
            {"username": "admin", "password": "admin-password"})
        self.assertEqual(status, 200, data)
        return set_cookie.split(";")[0], data["csrf_token"]

    def portal_login(self, username, ip):
        status, data, set_cookie = self.call(
            "POST", "/api/v1/portal/login",
            {"username": username, "password": "subscriber-password"},
            headers={"X-Forwarded-For": ip})
        self.assertEqual(status, 200, data)
        return set_cookie.split(";")[0]

    def test_subscribers_and_portal_flow(self):
        cookie, csrf = self.admin()
        status, sub, _ = self.call(
            "POST", "/api/v1/subscribers",
            {"username": "ali", "password": "subscriber-password",
             "name": "Ali", "max_ips": 1}, cookie, csrf)
        self.assertEqual(status, 201, sub)
        self.assertEqual(sub["ips"], [])
        self.assertIn("query_count_24h", sub)
        self.assertIn("sni_bytes_24h", sub)
        self.assertNotIn("password_hash", sub)

        portal = self.portal_login("ali", "198.51.100.9")
        status, me, _ = self.call(
            "GET", "/api/v1/portal/me", cookie=portal,
            headers={"X-Forwarded-For": "198.51.100.9"})
        self.assertEqual(status, 200, me)
        self.assertEqual(me["current_ip"], "198.51.100.9")
        self.assertFalse(me["ip_registered"])
        self.assertEqual(me["dns"]["ipv4"], PUBLIC_IP)
        self.assertEqual(me["access_mode"], "public")

        status, reg, _ = self.call(
            "POST", "/api/v1/portal/register-ip", {"label": "home"},
            cookie=portal, headers={"X-Forwarded-For": "198.51.100.9"})
        self.assertEqual(status, 201, reg)
        status, reg, _ = self.call(
            "POST", "/api/v1/portal/register-ip", {},
            cookie=portal, headers={"X-Forwarded-For": "198.51.100.9"})
        self.assertEqual(status, 200, reg)
        self.assertTrue(reg["already_registered"])

        # max_ips=1: a second IP is refused.
        status, err, _ = self.call(
            "POST", "/api/v1/portal/register-ip", {},
            cookie=portal, headers={"X-Forwarded-For": "198.51.100.20"})
        self.assertEqual(status, 409, err)
        self.assertEqual(err["error"]["code"], "max_ips")

        # Another subscriber cannot claim the same IP.
        status, sub2, _ = self.call(
            "POST", "/api/v1/subscribers",
            {"username": "sara", "password": "subscriber-password"},
            cookie, csrf)
        self.assertEqual(status, 201, sub2)
        portal2 = self.portal_login("sara", "198.51.100.9")
        status, err, _ = self.call(
            "POST", "/api/v1/portal/register-ip", {},
            cookie=portal2, headers={"X-Forwarded-For": "198.51.100.9"})
        self.assertEqual(status, 409, err)
        self.assertEqual(err["error"]["code"], "ip_bound_conflict")

        # Status + delete own IP, then registering the new IP works.
        status, st, _ = self.call(
            "GET", "/api/v1/portal/status", cookie=portal,
            headers={"X-Forwarded-For": "198.51.100.9"})
        self.assertEqual(status, 200, st)
        self.assertTrue(st["registered"])
        self.assertIn("smart_test_domain", st)
        status, me, _ = self.call(
            "GET", "/api/v1/portal/me", cookie=portal,
            headers={"X-Forwarded-For": "198.51.100.9"})
        ip_id = me["ips"][0]["id"]
        status, _d, _ = self.call(
            "DELETE", f"/api/v1/portal/ips/{ip_id}", cookie=portal)
        self.assertEqual(status, 200)
        status, reg, _ = self.call(
            "POST", "/api/v1/portal/register-ip", {},
            cookie=portal, headers={"X-Forwarded-For": "198.51.100.20"})
        self.assertEqual(status, 201, reg)

        # Admin list/reset/delete.
        status, items, _ = self.call(
            "GET", "/api/v1/subscribers", cookie=cookie)
        self.assertEqual(len(items["items"]), 2)
        status, _d, _ = self.call(
            "POST", f"/api/v1/subscribers/{sub2['id']}/reset-password",
            {"password": "new-password-123"}, cookie, csrf)
        self.assertEqual(status, 200)
        # Partial PUT: inline toggle sends only {enabled}.
        status, toggled, _ = self.call(
            "PUT", f"/api/v1/subscribers/{sub['id']}",
            {"enabled": False}, cookie, csrf)
        self.assertEqual(status, 200, toggled)
        self.assertFalse(toggled["enabled"])
        self.assertIn("queries_24h", toggled)
        self.assertIn("traffic_bytes_24h", toggled)
        status, toggled, _ = self.call(
            "PUT", f"/api/v1/subscribers/{sub['id']}",
            {"enabled": True, "expires": "2030-01-01"}, cookie, csrf)
        self.assertEqual(status, 200, toggled)
        self.assertTrue(toggled["enabled"])
        self.assertIsNotNone(toggled["expires_at"])
        # Portal page is served by the backend.
        status, page, _ = self.call("GET", "/portal")
        self.assertEqual(status, 200)
        self.assertIn("portal", page.lower())
        status, _d, _ = self.call(
            "DELETE", f"/api/v1/subscribers/{sub2['id']}", None, cookie, csrf)
        self.assertEqual(status, 200)

    def test_smart_api_and_system(self):
        cookie, csrf = self.admin()
        status, smart, _ = self.call("GET", "/api/v1/smart", cookie=cookie)
        self.assertEqual(status, 200, smart)
        self.assertEqual(smart["settings"]["access_mode"], "public")
        keys = {c["key"] for c in smart["categories"]}
        self.assertTrue({"gaming", "ai", "downloads"} <= keys)
        downloads = [c for c in smart["categories"]
                     if c["key"] == "downloads"][0]
        self.assertFalse(downloads["enabled"])
        self.assertIn("stats", smart)

        status, smart, _ = self.call(
            "PUT", "/api/v1/smart/settings",
            {"access_mode": "whitelist", "downloads_via_proxy": True,
             "categories": {"downloads": True, "social": False}},
            cookie, csrf)
        self.assertEqual(status, 200, smart)
        self.assertEqual(smart["settings"]["access_mode"], "whitelist")
        try:
            status, system, _ = self.call(
                "GET", "/api/v1/system", cookie=cookie)
            self.assertEqual(system["access_mode"], "whitelist")
            self.assertIn("subscribers_count", system)
            self.assertIn("registered_ips_count", system)
            self.assertIn("portal_url", system)
            status, settings, _ = self.call(
                "GET", "/api/v1/settings", cookie=cookie)
            self.assertEqual(settings["access_mode"], "whitelist")
            self.assertTrue(settings["smartdns_enabled"])
        finally:
            self.call("PUT", "/api/v1/smart/settings",
                      {"access_mode": "public"}, cookie, csrf)

        status, domain, _ = self.call(
            "POST", "/api/v1/smart/domains",
            {"domain": "example.org", "note": "test"}, cookie, csrf)
        self.assertEqual(status, 201, domain)
        status, domain, _ = self.call(
            "PUT", f"/api/v1/smart/domains/{domain['id']}",
            {"enabled": False}, cookie, csrf)
        self.assertEqual(status, 200, domain)
        self.assertEqual(domain["enabled"], 0)
        status, _d, _ = self.call(
            "DELETE", f"/api/v1/smart/domains/{domain['id']}", None, cookie, csrf)
        self.assertEqual(status, 200)


if __name__ == "__main__":
    unittest.main()
