"""v0.3.1 regression tests: keep-alive poisoning, CSRF, full API smoke.

The headline bug: error replies (403 CSRF / 401 / 404) were sent before
the request body was read, leaving JSON in the socket. The next request
reusing that keep-alive connection had its request line parsed out of
the leftover body -> bare HTML 400/501, so users had to click twice.
"""
import http.client
import json
import os
import socket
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
from app.main import build_app


class V031Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        cls.db_path = tmp.name
        cls.db = Database(tmp.name)
        cls.db.set_setting("server_secret", "persisted-secret")
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin", time.time()))
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("viewer", auth.hash_password("viewer-password"), "viewer", time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "persisted-secret", static_dir)
        # Never hit the network in tests.
        cls.app.engine.resolver.refresh_blocklist = lambda fetch=None: {
            "count": 3, "errors": [], "updated": True}
        cls.app.engine.resolver.test_upstreams = lambda ips, timeout=3.0: [
            {"ip": ip, "ok": True, "latency_ms": 1.0} for ip in ips]
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever,
                                      daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def conn(self):
        return http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)

    def call_on(self, conn, method, path, body=None, cookie=None, csrf=None,
                headers=None, raw_body=None):
        hdrs = {"Content-Type": "application/json"}
        if cookie:
            hdrs["Cookie"] = cookie
        if csrf:
            hdrs["X-CSRF-Token"] = csrf
        hdrs.update(headers or {})
        payload = raw_body if raw_body is not None else (
            json.dumps(body) if body is not None else None)
        conn.request(method, path, payload, hdrs)
        resp = conn.getresponse()
        raw = resp.read()
        try:
            data = json.loads(raw)
        except (json.JSONDecodeError, UnicodeDecodeError):
            data = raw.decode("utf-8", "replace")
        return resp.status, data, resp

    def call(self, *args, **kwargs):
        conn = self.conn()
        try:
            status, data, resp = self.call_on(conn, *args, **kwargs)
            return status, data, resp.getheader("Set-Cookie")
        finally:
            conn.close()

    def login(self, conn=None):
        own = conn is None
        conn = conn or self.conn()
        status, data, resp = self.call_on(
            conn, "POST", "/api/v1/auth/login",
            {"username": "admin", "password": "admin-password"})
        self.assertEqual(status, 200, data)
        cookies = resp.getheader("Set-Cookie") or ""
        # Both cookies are set (session + double-submit CSRF).
        self.assertIn("giksdns_session=", cookies)
        self.assertIn("giksdns_csrf=", cookies)
        cookie = cookies.split(";")[0]
        if own:
            conn.close()
        return cookie, data["csrf_token"]


class TestKeepAlivePoisoning(V031Base):
    def test_bad_csrf_then_good_put_same_connection(self):
        conn = self.conn()
        cookie, csrf = self.login(conn)
        status, data, _ = self.call_on(
            conn, "PUT", "/api/v1/smart/settings",
            {"access_mode": "whitelist"}, cookie=cookie, csrf="stale-token")
        self.assertEqual(status, 403, data)
        self.assertEqual(data["error"]["code"], "csrf")
        # Error carries the fresh token for a one-shot retry.
        self.assertEqual(data["csrf_token"], csrf)
        # THE regression: next request on the SAME connection must work.
        status, data, _ = self.call_on(
            conn, "PUT", "/api/v1/smart/settings",
            {"access_mode": "whitelist"}, cookie=cookie, csrf=csrf)
        self.assertEqual(status, 200, data)
        self.assertEqual(data["settings"]["access_mode"], "whitelist")
        status, data, _ = self.call_on(
            conn, "PUT", "/api/v1/smart/settings",
            {"access_mode": "public"}, cookie=cookie, csrf=csrf)
        self.assertEqual(status, 200, data)
        conn.close()

    def test_error_paths_do_not_poison_connection(self):
        conn = self.conn()
        cookie, csrf = self.login(conn)
        cases = [
            # 401 (no cookie) with a body
            ("POST", "/api/v1/zones", {"name": "x.com"}, {}),
            # 404 with a body
            ("POST", "/api/v1/nope", {"a": 1},
             {"cookie": cookie, "csrf": csrf}),
            # 422 validation with a body
            ("POST", "/api/v1/zones", {"name": "not a domain!!"},
             {"cookie": cookie, "csrf": csrf}),
            # 400 bad JSON
            ("POST", "/api/v1/zones", None,
             {"cookie": cookie, "csrf": csrf, "raw_body": "{oops"}),
            # 405 static with a body
            ("POST", "/", {"a": 1}, {}),
            # DELETE with a body
            ("DELETE", "/api/v1/zones/99999", {"a": 1},
             {"cookie": cookie, "csrf": csrf}),
            # GET with a body
            ("GET", "/api/v1/dashboard", {"a": 1}, {"cookie": cookie}),
        ]
        for method, path, body, kw in cases:
            status, data, _ = self.call_on(conn, method, path, body, **kw)
            self.assertNotIn(status, (400, 501) if path != "/api/v1/zones"
                             or body is not None else (501,),
                             (method, path, status, data))
            self.assertNotIsInstance(data, str, (method, path, data))
            # Connection still healthy afterwards.
            status, data, _ = self.call_on(
                conn, "GET", "/api/v1/auth/me", cookie=cookie)
            self.assertEqual(status, 200, (method, path, data))
            self.assertEqual(data["csrf_token"], csrf)
        conn.close()

    def test_methods_never_bare_501(self):
        conn = self.conn()
        cookie, csrf = self.login(conn)
        status, data, resp = self.call_on(conn, "HEAD", "/")
        self.assertEqual(status, 200)
        self.assertEqual(data, "")
        status, data, _ = self.call_on(conn, "OPTIONS", "/api/v1/zones",
                                       {"a": 1})
        self.assertEqual(status, 200, data)
        status, data, _ = self.call_on(
            conn, "PATCH", "/api/v1/smart/settings",
            {"smartdns_enabled": True}, cookie=cookie, csrf=csrf)
        self.assertEqual(status, 200, data)
        for method in ("TRACE", "CONNECT"):
            status, data, _ = self.call_on(conn, method, "/api/v1/zones",
                                           {"a": 1})
            self.assertEqual(status, 405, (method, data))
            self.assertIsInstance(data, dict)
        status, data, _ = self.call_on(conn, "GET", "/api/v1/health")
        self.assertEqual(status, 200, data)
        conn.close()

    def test_empty_and_large_and_nonobject_bodies(self):
        conn = self.conn()
        cookie, csrf = self.login(conn)
        # Empty body POST
        status, data, _ = self.call_on(
            conn, "POST", "/api/v1/auth/logout", None, cookie=cookie,
            csrf=csrf, raw_body=b"")
        self.assertEqual(status, 200, data)
        cookie, csrf = self.login(conn)
        # Non-object JSON -> 400 JSON, connection survives
        status, data, _ = self.call_on(
            conn, "POST", "/api/v1/zones", None, cookie=cookie, csrf=csrf,
            raw_body=b"[1,2,3]")
        self.assertEqual(status, 400, data)
        # Large-but-legal body (unknown settings keys are ignored)
        status, data, _ = self.call_on(
            conn, "PUT", "/api/v1/settings",
            {"pad": "x" * (1024 * 1024)}, cookie=cookie, csrf=csrf)
        self.assertEqual(status, 200, str(data)[:200])
        status, data, _ = self.call_on(conn, "GET", "/api/v1/health")
        self.assertEqual(status, 200, data)
        conn.close()

    def test_chunked_and_expect_100_and_bad_content_length(self):
        cookie, csrf = self.login()
        # Chunked request body via raw socket, then reuse the connection.
        sock = socket.create_connection(("127.0.0.1", self.port), timeout=10)
        body = json.dumps({"access_mode": "public"}).encode()
        sock.sendall(
            b"PUT /api/v1/smart/settings HTTP/1.1\r\nHost: x\r\n"
            b"Content-Type: application/json\r\n"
            b"Transfer-Encoding: chunked\r\n"
            b"Cookie: " + cookie.encode() + b"\r\n"
            b"X-CSRF-Token: " + csrf.encode() + b"\r\n\r\n"
            + b"%x\r\n" % len(body) + body + b"\r\n0\r\n\r\n")
        resp = http.client.HTTPResponse(sock)
        resp.begin(); raw = resp.read()
        self.assertEqual(resp.status, 200, raw)
        sock.sendall(b"GET /api/v1/health HTTP/1.1\r\nHost: x\r\n\r\n")
        resp = http.client.HTTPResponse(sock)
        resp.begin(); resp.read()
        self.assertEqual(resp.status, 200)
        sock.close()

        # Expect: 100-continue
        sock = socket.create_connection(("127.0.0.1", self.port), timeout=10)
        sock.sendall(
            b"PUT /api/v1/smart/settings HTTP/1.1\r\nHost: x\r\n"
            b"Content-Type: application/json\r\nExpect: 100-continue\r\n"
            b"Content-Length: " + str(len(body)).encode() + b"\r\n"
            b"Cookie: " + cookie.encode() + b"\r\n"
            b"X-CSRF-Token: " + csrf.encode() + b"\r\n\r\n")
        self.assertIn(b"100", sock.recv(4096))
        sock.sendall(body)
        resp = http.client.HTTPResponse(sock)
        resp.begin(); resp.read()
        self.assertEqual(resp.status, 200)
        sock.close()

        # Malformed Content-Length -> JSON 400 + close, never HTML 501.
        sock = socket.create_connection(("127.0.0.1", self.port), timeout=10)
        sock.sendall(b"POST /api/v1/zones HTTP/1.1\r\nHost: x\r\n"
                     b"Content-Length: banana\r\n\r\n{}")
        raw = sock.recv(8192)
        self.assertIn(b"400", raw.split(b"\r\n")[0])
        self.assertIn(b"application/json", raw)
        sock.close()

    def test_concurrent_requests(self):
        cookie, csrf = self.login()
        errors = []

        def worker(n):
            try:
                conn = self.conn()
                for i in range(10):
                    status, data, _ = self.call_on(
                        conn, "PUT", "/api/v1/smart/settings",
                        {"smartdns_enabled": i % 2 == 0},
                        cookie=cookie, csrf=csrf)
                    assert status == 200, (status, data)
                    status, data, _ = self.call_on(
                        conn, "GET", "/api/v1/dashboard", cookie=cookie)
                    assert status == 200, (status, data)
                conn.close()
            except Exception as err:  # noqa: BLE001
                errors.append(err)

        threads = [threading.Thread(target=worker, args=(n,))
                   for n in range(8)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual(errors, [])


class TestSecretPersistence(V031Base):
    def test_persisted_secret_wins_over_env(self):
        old = os.environ.get("GIKSDNS_SECRET")
        os.environ["GIKSDNS_SECRET"] = "a-different-env-secret"
        try:
            app = build_app(db_path=self.db_path)
        finally:
            if old is None:
                os.environ.pop("GIKSDNS_SECRET", None)
            else:
                os.environ["GIKSDNS_SECRET"] = old
        self.assertEqual(app.secret, "persisted-secret")

    def test_settings_and_backup_do_not_leak_secret(self):
        cookie, csrf = self.login()
        status, data, _ = self.call("GET", "/api/v1/settings", cookie=cookie)
        self.assertEqual(status, 200, data)
        self.assertNotIn("server_secret", data)
        status, data, _ = self.call("GET", "/api/v1/backup/export",
                                    cookie=cookie)
        self.assertEqual(status, 200)
        keys = [r["key"] for r in data["settings"]]
        self.assertNotIn("server_secret", keys)


class TestFullApiSmoke(V031Base):
    def test_every_section(self):
        cookie, csrf = self.login()
        ok = lambda s, d, want=(200, 201): self.assertIn(s, want, d)  # noqa

        for path in ("/api/v1/dashboard", "/api/v1/analytics?hours=24",
                     "/api/v1/analytics?hours=banana", "/api/v1/system",
                     "/api/v1/queries?limit=banana", "/api/v1/audit",
                     "/api/v1/settings", "/api/v1/smart",
                     "/api/v1/subscribers", "/api/v1/profiles",
                     "/api/v1/resolver-clients", "/api/v1/blocklist",
                     "/api/v1/users", "/api/v1/api-keys",
                     "/api/v1/game-servers", "/api/v1/ddns-hosts",
                     "/api/v1/zones"):
            status, data, _ = self.call("GET", path, cookie=cookie)
            ok(status, (path, data))

        # Zones / records / export / import / template
        status, zone, _ = self.call("POST", "/api/v1/zones",
                                    {"name": "smoke.example"},
                                    cookie, csrf)
        ok(status, zone, (201,))
        zid = zone["id"]
        status, rec, _ = self.call(
            "POST", f"/api/v1/zones/{zid}/records",
            {"name": "@", "type": "A", "content": "192.0.2.10", "ttl": 300},
            cookie, csrf)
        ok(status, rec, (201,))
        rid = rec["id"]
        status, data, _ = self.call("PUT", f"/api/v1/records/{rid}",
                                    {"content": "192.0.2.11"}, cookie, csrf)
        ok(status, data)
        status, data, _ = self.call(
            "POST", f"/api/v1/zones/{zid}/templates",
            {"template": "website", "ip": "192.0.2.20"}, cookie, csrf)
        ok(status, data)
        status, data, _ = self.call(
            "GET", f"/api/v1/zones/{zid}/export?format=bind", cookie=cookie)
        ok(status, data)
        self.assertIn("$ORIGIN", data)
        status, data, _ = self.call(
            "POST", "/api/v1/zones/import",
            {"name": "imported.example",
             "records": [{"name": "@", "type": "A",
                          "content": "192.0.2.30", "ttl": 60}]},
            cookie, csrf)
        ok(status, data)
        status, data, _ = self.call(
            "POST", "/api/v1/tools/lookup",
            {"name": "smoke.example", "type": "A", "source": "local"},
            cookie, csrf)
        ok(status, data)
        self.assertTrue(data["answers"])

        # Game servers + DDNS
        status, game, _ = self.call(
            "POST", "/api/v1/game-servers",
            {"name": "mc", "game_type": "minecraft", "ip": "192.0.2.40",
             "port": 25565, "zone_id": zid, "hostname": "play"},
            cookie, csrf)
        ok(status, game, (201,))
        status, data, _ = self.call(
            "POST", f"/api/v1/game-servers/{game['id']}/check", {},
            cookie, csrf)
        ok(status, data)
        status, ddns, _ = self.call(
            "POST", "/api/v1/ddns-hosts",
            {"zone_id": zid, "hostname": "home"}, cookie, csrf)
        ok(status, ddns, (201,))
        status, data, _ = self.call(
            "GET", f"/ddns/update?host=home.smoke.example"
                   f"&token={ddns['token']}&ip=192.0.2.50")
        ok(status, data)
        self.assertIn("good", data)

        # Users / API keys / TOTP
        status, user, _ = self.call(
            "POST", "/api/v1/users",
            {"username": "op1", "password": "operator-password",
             "role": "operator"}, cookie, csrf)
        ok(status, user, (201,))
        status, key, _ = self.call("POST", "/api/v1/api-keys",
                                   {"name": "smoke"}, cookie, csrf)
        ok(status, key, (201,))
        conn = self.conn()
        status, data, _ = self.call_on(
            conn, "GET", "/api/v1/dashboard",
            headers={"X-API-Key": key["key"]})
        ok(status, data)
        conn.close()
        status, totp, _ = self.call("POST", "/api/v1/auth/totp/setup", {},
                                    cookie, csrf)
        ok(status, totp)
        code = auth._totp_at(totp["secret"], int(time.time()) // 30)
        status, data, _ = self.call("POST", "/api/v1/auth/totp/enable",
                                    {"code": code}, cookie, csrf)
        ok(status, data)
        status, data, _ = self.call(
            "POST", "/api/v1/auth/totp/disable",
            {"password": "admin-password"}, cookie, csrf)
        ok(status, data)

        # Profiles / clients / blocklist / upstreams
        status, profile, _ = self.call(
            "POST", "/api/v1/profiles",
            {"name": "Smoke", "upstreams": ["1.1.1.1"],
             "block_ads": True, "block_malware": True}, cookie, csrf)
        ok(status, profile, (201,))
        status, client, _ = self.call(
            "POST", "/api/v1/resolver-clients",
            {"cidr": "203.0.113.0/24", "profile_id": profile["id"],
             "name": "smoke-net"}, cookie, csrf)
        ok(status, client, (201,))
        status, data, _ = self.call(
            "PUT", f"/api/v1/resolver-clients/{client['id']}",
            {"enabled": False}, cookie, csrf)
        ok(status, data)
        status, blocked, _ = self.call(
            "POST", "/api/v1/blocklist",
            {"domain": "ads.smoke.example", "list_type": "deny"},
            cookie, csrf)
        ok(status, blocked, (201,))
        status, data, _ = self.call("POST", "/api/v1/blocklist/refresh", {},
                                    cookie, csrf)
        ok(status, data)
        self.assertEqual(data["remote_count"], 3)
        status, data, _ = self.call(
            "POST", "/api/v1/upstreams/test",
            {"upstreams": ["1.1.1.1", "8.8.8.8"]}, cookie, csrf)
        ok(status, data)
        self.assertEqual(len(data["results"]), 2)

        # Settings + smart + subscribers + portal
        status, data, _ = self.call(
            "PUT", "/api/v1/settings",
            {"rate_limit_qps": "not-a-number"}, cookie, csrf)
        self.assertEqual(status, 422, data)
        status, data, _ = self.call(
            "PUT", "/api/v1/settings", {"doh_public": True}, cookie, csrf)
        ok(status, data)
        status, domain, _ = self.call(
            "POST", "/api/v1/smart/domains",
            {"domain": "smart.smoke.example"}, cookie, csrf)
        ok(status, domain, (201,))
        status, data, _ = self.call(
            "PUT", f"/api/v1/smart/domains/{domain['id']}",
            {"enabled": False}, cookie, csrf)
        ok(status, data)
        status, sub, _ = self.call(
            "POST", "/api/v1/subscribers",
            {"username": "sub1", "password": "subscriber-password",
             "max_ips": 2}, cookie, csrf)
        ok(status, sub, (201,))
        conn = self.conn()
        status, data, resp = self.call_on(
            conn, "POST", "/api/v1/portal/login",
            {"username": "sub1", "password": "subscriber-password"},
            headers={"X-Forwarded-For": "198.51.100.7"})
        ok(status, data)
        portal_cookie = (resp.getheader("Set-Cookie") or "").split(";")[0]
        status, data, _ = self.call_on(
            conn, "POST", "/api/v1/portal/register-ip", {},
            cookie=portal_cookie,
            headers={"X-Forwarded-For": "198.51.100.7"})
        ok(status, data)
        status, data, _ = self.call_on(
            conn, "GET", "/api/v1/portal/me", cookie=portal_cookie,
            headers={"X-Forwarded-For": "198.51.100.7"})
        ok(status, data)
        self.assertTrue(data["ip_registered"])
        status, data, _ = self.call_on(
            conn, "GET", "/api/v1/portal/status", cookie=portal_cookie,
            headers={"X-Forwarded-For": "198.51.100.7"})
        ok(status, data)
        status, data, _ = self.call_on(
            conn, "POST", "/api/v1/portal/logout", {}, cookie=portal_cookie)
        ok(status, data)
        conn.close()

        # Metrics / DoH / backup round-trip
        conn = self.conn()
        status, data, _ = self.call_on(conn, "GET", "/metrics", cookie=cookie)
        ok(status, data)
        self.assertIn("giksdns_queries_total", data)
        status, data, _ = self.call_on(
            conn, "GET", "/dns-query?name=smoke.example&type=A",
            headers={"Accept": "application/dns-json"})
        ok(status, data)
        packet = dns_wire.build_query_packet("smoke.example", "A")
        status, data, resp = self.call_on(
            conn, "POST", "/dns-query", raw_body=packet,
            headers={"Content-Type": "application/dns-message"})
        ok(status, data)
        conn.close()
        status, backup, _ = self.call("GET", "/api/v1/backup/export",
                                      cookie=cookie)
        ok(status, backup)
        status, data, _ = self.call("POST", "/api/v1/backup/restore",
                                    {"backup": backup}, cookie, csrf)
        ok(status, data)
        # Session + CSRF still valid after restore (secret preserved).
        status, data, _ = self.call("GET", "/api/v1/auth/me", cookie=cookie)
        ok(status, data)
        self.assertEqual(data["csrf_token"], csrf)

        # Cleanup-ish deletes exercise DELETE routes.
        for path in (f"/api/v1/smart/domains/{domain['id']}",
                     f"/api/v1/blocklist/{blocked['id']}",
                     f"/api/v1/resolver-clients/{client['id']}",
                     f"/api/v1/profiles/{profile['id']}",
                     f"/api/v1/ddns-hosts/{ddns['id']}",
                     f"/api/v1/game-servers/{game['id']}",
                     f"/api/v1/subscribers/{sub['id']}",
                     f"/api/v1/users/{user['id']}",
                     f"/api/v1/zones/{zid}"):
            status, data, _ = self.call("DELETE", path, {}, cookie, csrf)
            ok(status, (path, data))


if __name__ == "__main__":
    unittest.main()
