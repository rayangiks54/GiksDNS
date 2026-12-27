import http.client
import json
import os
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import auth
from app.api import App, serve
from app.db import Database
from app.dns_server import DNSEngine


class TestApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        cls.db = Database(tmp.name)
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin", time.time()))
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
            ("viewer", auth.hash_password("viewer-password"), "viewer", time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "test-secret", static_dir)
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def call(self, method, path, body=None, cookie=None, csrf=None, api_key=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        headers = {"Content-Type": "application/json"}
        if cookie:
            headers["Cookie"] = cookie
        if csrf:
            headers["X-CSRF-Token"] = csrf
        if api_key:
            headers["X-API-Key"] = api_key
        conn.request(method, path, json.dumps(body) if body is not None else None, headers)
        resp = conn.getresponse()
        raw = resp.read()
        conn.close()
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            data = raw.decode("utf-8", "replace")
        return resp.status, data, resp.getheader("Set-Cookie")

    def login(self, username="admin", password="admin-password"):
        status, data, set_cookie = self.call(
            "POST", "/api/v1/auth/login", {"username": username, "password": password})
        self.assertEqual(status, 200, data)
        cookie = set_cookie.split(";")[0]
        return cookie, data["csrf_token"]

    def test_static_panel_assets(self):
        for path, needle in [("/", "/static/app.js"),
                             ("/static/app.js", "GiksDNS"),
                             ("/static/app.css", "{"),
                             ("/app.js", "GiksDNS")]:
            status, data, _ = self.call("GET", path)
            self.assertEqual(status, 200, path)
            self.assertIn(needle, data, path)

    def test_health_public(self):
        status, data, _ = self.call("GET", "/api/v1/health")
        self.assertEqual(status, 200)
        self.assertEqual(data["status"], "ok")

    def test_login_required(self):
        status, _data, _ = self.call("GET", "/api/v1/zones")
        self.assertEqual(status, 401)

    def test_bad_login(self):
        status, _data, _ = self.call(
            "POST", "/api/v1/auth/login", {"username": "admin", "password": "nope-nope"})
        self.assertEqual(status, 401)

    def test_csrf_required(self):
        cookie, _csrf = self.login()
        status, _data, _ = self.call(
            "POST", "/api/v1/zones", {"name": "csrf-test.com"}, cookie=cookie)
        self.assertEqual(status, 403)

    def test_zone_record_flow_and_lookup(self):
        cookie, csrf = self.login()
        status, zone, _ = self.call(
            "POST", "/api/v1/zones", {"name": "example.com"}, cookie, csrf)
        self.assertEqual(status, 201, zone)
        zid = zone["id"]
        status, record, _ = self.call(
            "POST", f"/api/v1/zones/{zid}/records",
            {"name": "@", "type": "A", "content": "192.0.2.55", "ttl": 300},
            cookie, csrf)
        self.assertEqual(status, 201, record)
        # Invalid record rejected
        status, _data, _ = self.call(
            "POST", f"/api/v1/zones/{zid}/records",
            {"name": "bad", "type": "A", "content": "not-an-ip"}, cookie, csrf)
        self.assertEqual(status, 422)
        # Lookup tool sees it
        status, result, _ = self.call(
            "POST", "/api/v1/tools/lookup",
            {"name": "example.com", "type": "A", "source": "local"}, cookie, csrf)
        self.assertEqual(status, 200, result)
        self.assertEqual(result["answers"][0]["content"], "192.0.2.55")
        # Dashboard works
        status, dash, _ = self.call("GET", "/api/v1/dashboard", cookie=cookie)
        self.assertEqual(status, 200)
        self.assertGreaterEqual(dash["totals"]["zones"], 1)
        self.assertEqual(len(dash["queries_24h"]), 24)

    def test_viewer_read_only(self):
        cookie, csrf = self.login("viewer", "viewer-password")
        status, _data, _ = self.call("GET", "/api/v1/zones", cookie=cookie)
        self.assertEqual(status, 200)
        status, _data, _ = self.call(
            "POST", "/api/v1/zones", {"name": "viewer-test.com"}, cookie, csrf)
        self.assertEqual(status, 403)

    def test_api_key_auth(self):
        cookie, csrf = self.login()
        status, key_data, _ = self.call(
            "POST", "/api/v1/api-keys", {"name": "test"}, cookie, csrf)
        self.assertEqual(status, 201, key_data)
        status, zones, _ = self.call("GET", "/api/v1/zones", api_key=key_data["key"])
        self.assertEqual(status, 200)

    def test_ddns_flow(self):
        cookie, csrf = self.login()
        status, zone, _ = self.call(
            "POST", "/api/v1/zones", {"name": "ddns-test.com"}, cookie, csrf)
        if status == 409:
            _s, zones, _ = self.call("GET", "/api/v1/zones", cookie=cookie)
            zone = next(z for z in zones["items"] if z["name"] == "ddns-test.com")
        status, host, _ = self.call(
            "POST", "/api/v1/ddns-hosts",
            {"zone_id": zone["id"], "hostname": "home"}, cookie, csrf)
        self.assertEqual(status, 201, host)
        status, text, _ = self.call(
            "GET", f"/ddns/update?host=home.ddns-test.com&token={host['token']}&ip=192.0.2.99")
        self.assertEqual(status, 200)
        self.assertTrue(text.startswith("good"))
        status, text, _ = self.call(
            "GET", "/ddns/update?host=home.ddns-test.com&token=wrong&ip=192.0.2.99")
        self.assertEqual(status, 401)

    def test_doh_json(self):
        cookie, _csrf = self.login()
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.request("GET", "/dns-query?name=home.ddns-test.com&type=A",
                     headers={"Cookie": cookie, "Accept": "application/dns-json"})
        resp = conn.getresponse()
        data = json.loads(resp.read())
        conn.close()
        self.assertEqual(resp.status, 200)
        self.assertEqual(data["Status"], 0)


if __name__ == "__main__":
    unittest.main()
