"""v0.7.0 tests: portal manual IP + branding, bulk subscribers,
sessions, alert center, analytics extras, auto-backup, expiry warnings."""
import datetime
import http.client
import json
import os
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import alerts, auth
from app.api import App, serve
from app.db import Database, list_auto_backups, run_auto_backup
from app.dns_server import DNSEngine


class V070Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.mkdtemp()
        cls.db_path = os.path.join(tmp, "giksdns.db")
        cls.db = Database(cls.db_path)
        cls.admin_id = cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        cls.viewer_id = cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("viewer", auth.hash_password("viewer-password"), "viewer",
             time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "test-secret", static_dir)
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever,
                                      daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def setUp(self):
        for table in ("query_log", "sni_log", "audit_log", "alerts",
                      "subscriber_ips", "portal_sessions", "subscribers",
                      "sessions"):
            self.db.execute(f"DELETE FROM {table}")
        self.app.manual_ip_registrations = {}
        self.db.set_setting("portal_title", "")
        self.db.set_setting("portal_announcement", "")
        self.db.set_setting("auto_backup_hours", "24")
        self.db.set_setting("auto_backup_keep", "7")
        self.db.set_setting("alert_webhook_url", "")
        self.cookie, self.csrf = self.login()

    # -- helpers ---------------------------------------------------------
    def call(self, method, path, body=None, cookie=None, csrf=None,
             headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        hdrs = {"Content-Type": "application/json"}
        if cookie:
            hdrs["Cookie"] = cookie
        if csrf:
            hdrs["X-CSRF-Token"] = csrf
        if headers:
            hdrs.update(headers)
        conn.request(method, path,
                     json.dumps(body) if body is not None else None, hdrs)
        resp = conn.getresponse()
        raw = resp.read()
        set_cookie = resp.getheader("Set-Cookie") or ""
        conn.close()
        try:
            data = json.loads(raw)
        except (json.JSONDecodeError, UnicodeDecodeError):
            data = raw.decode("utf-8", "replace")
        return resp.status, data, set_cookie

    def login(self, username="admin", password="admin-password"):
        status, data, cookies = self.call(
            "POST", "/api/v1/auth/login",
            {"username": username, "password": password},
            headers={"User-Agent": "TestBrowser/1.0"})
        self.assertEqual(status, 200, data)
        cookie = next(part.strip().split(";")[0]
                      for part in cookies.split(",")
                      if "giksdns_session=" in part)
        return cookie, data["csrf_token"]

    def api(self, method, path, body=None):
        return self.call(method, path, body, self.cookie, self.csrf)

    def add_subscriber(self, username="ali", max_ips=3, expires_at=None,
                       password="sub-password"):
        return self.db.execute(
            "INSERT INTO subscribers(username,password_hash,name,enabled,"
            "expires_at,max_ips,created_at) VALUES(?,?,?,?,?,?,?)",
            (username, auth.hash_password(password), username, 1,
             expires_at, max_ips, time.time()))

    def portal_login(self, username="ali", password="sub-password"):
        status, data, cookies = self.call(
            "POST", "/api/v1/portal/login",
            {"username": username, "password": password})
        self.assertEqual(status, 200, data)
        return next(part.strip().split(";")[0]
                    for part in cookies.split(",")
                    if "giksdns_portal=" in part)

    def portal(self, method, path, cookie, body=None):
        return self.call(method, path, body, cookie)


class TestPortalManualIp(V070Base):
    def test_manual_ip_register_and_idempotent(self):
        self.add_subscriber()
        cookie = self.portal_login()
        status, data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie,
            {"ip": "8.8.4.4"})
        self.assertEqual(status, 201, data)
        self.assertEqual(data["ip"], "8.8.4.4")
        self.assertTrue(data["manual"])
        status, data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie,
            {"ip": "8.8.4.4"})
        self.assertEqual(status, 200, data)
        self.assertTrue(data["already_registered"])
        audit = self.db.query_one(
            "SELECT * FROM audit_log WHERE action='portal.register_ip'")
        self.assertIn("manual", audit["details"])

    def test_manual_ip_rejects_non_global_and_garbage(self):
        self.add_subscriber()
        cookie = self.portal_login()
        for bad in ("192.168.1.5", "10.0.0.1", "127.0.0.1", "169.254.1.1",
                    "224.0.0.1", "::1", "100.64.1.1", "not-an-ip", 12345):
            status, data, _ = self.portal(
                "POST", "/api/v1/portal/register-ip", cookie, {"ip": bad})
            self.assertEqual(status, 422, (bad, data))
        self.assertEqual(self.db.query("SELECT * FROM subscriber_ips"), [])

    def test_manual_ip_conflict_and_max_ips(self):
        owner = self.add_subscriber("owner")
        self.db.execute(
            "INSERT INTO subscriber_ips(subscriber_id,ip,created_at)"
            " VALUES(?,?,?)", (owner, "9.9.9.9", time.time()))
        self.add_subscriber("ali", max_ips=1)
        cookie = self.portal_login()
        status, _data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie, {"ip": "9.9.9.9"})
        self.assertEqual(status, 409)
        status, _data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie, {"ip": "8.8.8.8"})
        self.assertEqual(status, 201)
        status, data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie, {"ip": "1.1.1.1"})
        self.assertEqual(status, 409, data)

    def test_manual_ip_rate_limit(self):
        self.add_subscriber(max_ips=100)
        cookie = self.portal_login()
        for i in range(20):
            status, data, _ = self.portal(
                "POST", "/api/v1/portal/register-ip", cookie,
                {"ip": f"8.8.8.{i + 1}"})
            self.assertEqual(status, 201, data)
        status, _data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie, {"ip": "8.8.9.9"})
        self.assertEqual(status, 429)

    def test_empty_ip_keeps_current_ip_behaviour(self):
        self.add_subscriber()
        cookie = self.portal_login()
        status, data, _ = self.portal(
            "POST", "/api/v1/portal/register-ip", cookie, {"ip": "  "})
        self.assertEqual(status, 201, data)
        self.assertEqual(data["ip"], "127.0.0.1")
        self.assertFalse(data["manual"])


class TestPortalBranding(V070Base):
    def test_settings_roundtrip_and_portal_payload(self):
        status, data, _ = self.api("PUT", "/api/v1/settings", {
            "portal_title": "GiksDNS من",
            "portal_announcement": "سرور جمعه شب آپدیت می‌شه"})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["portal_title"], "GiksDNS من")
        self.add_subscriber()
        cookie = self.portal_login()
        for path in ("/api/v1/portal/me", "/api/v1/portal/status"):
            status, data, _ = self.portal("GET", path, cookie)
            self.assertEqual(status, 200, data)
            self.assertEqual(data["portal_title"], "GiksDNS من")
            self.assertEqual(data["announcement"],
                             "سرور جمعه شب آپدیت می‌شه")

    def test_settings_validation(self):
        status, _data, _ = self.api("PUT", "/api/v1/settings",
                                    {"portal_title": "x" * 81})
        self.assertEqual(status, 422)
        status, _data, _ = self.api("PUT", "/api/v1/settings",
                                    {"portal_announcement": "x" * 501})
        self.assertEqual(status, 422)
        status, _data, _ = self.api("PUT", "/api/v1/settings",
                                    {"portal_title": 42})
        self.assertEqual(status, 422)


class TestBulkSubscribers(V070Base):
    def test_bulk_create_generated(self):
        self.add_subscriber("user2")  # taken name must be skipped
        status, data, _ = self.api("POST", "/api/v1/subscribers/bulk", {
            "count": 3, "prefix": "user", "expires_days": 30,
            "max_ips": 2, "traffic_limit_gb": 50,
            "traffic_period_days": 30, "note": "batch"})
        self.assertEqual(status, 201, data)
        usernames = [c["username"] for c in data["created"]]
        self.assertEqual(usernames, ["user1", "user3", "user4"])
        passwords = [c["password"] for c in data["created"]]
        self.assertTrue(all(len(p) == 12 for p in passwords))
        self.assertEqual(len(set(passwords)), 3)
        row = self.db.query_one(
            "SELECT * FROM subscribers WHERE username='user1'")
        self.assertTrue(auth.verify_password(passwords[0],
                                             row["password_hash"]))
        self.assertAlmostEqual(row["expires_at"],
                               time.time() + 30 * 86400, delta=60)
        self.assertEqual(row["traffic_limit_gb"], 50)

    def test_bulk_shared_password_and_length(self):
        status, data, _ = self.api("POST", "/api/v1/subscribers/bulk", {
            "count": 2, "prefix": "vip", "password": "shared-pass-1"})
        self.assertEqual(status, 201, data)
        self.assertTrue(all(c["password"] == "shared-pass-1"
                            for c in data["created"]))
        status, data, _ = self.api("POST", "/api/v1/subscribers/bulk", {
            "count": 1, "prefix": "long", "password_length": 20})
        self.assertEqual(len(data["created"][0]["password"]), 20)

    def test_bulk_validation_creates_nobody(self):
        for body in ({"count": 0}, {"count": 101}, {"count": "x"},
                     {"count": 2, "prefix": "bad prefix!"},
                     {"count": 2, "password": "short"},
                     {"count": 2, "expires_days": -1},
                     {"count": 2, "max_ips": 0},
                     {"count": 2, "traffic_limit_gb": -5}):
            status, data, _ = self.api(
                "POST", "/api/v1/subscribers/bulk", body)
            self.assertEqual(status, 422, (body, data))
        self.assertEqual(self.db.query("SELECT * FROM subscribers"), [])

    def test_bulk_admin_only(self):
        cookie, csrf = self.login("viewer", "viewer-password")
        status, _data, _ = self.call(
            "POST", "/api/v1/subscribers/bulk", {"count": 1}, cookie, csrf)
        self.assertEqual(status, 403)


class TestSessions(V070Base):
    def test_list_and_revoke(self):
        self.login()  # second admin session
        status, data, _ = self.api("GET", "/api/v1/sessions")
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["items"]), 2)
        current = [i for i in data["items"] if i["current"]]
        self.assertEqual(len(current), 1)
        self.assertEqual(current[0]["username"], "admin")
        self.assertEqual(current[0]["user_agent"], "TestBrowser/1.0")
        self.assertEqual(current[0]["ip"], "127.0.0.1")
        other = [i for i in data["items"] if not i["current"]][0]
        status, data, _ = self.api(
            "DELETE", f"/api/v1/sessions/{other['id']}")
        self.assertEqual(status, 200, data)
        self.assertFalse(data["current"])
        status, data, _ = self.api("GET", "/api/v1/sessions")
        self.assertEqual(len(data["items"]), 1)

    def test_non_admin_sees_own_only_and_cannot_revoke_others(self):
        status, data, _ = self.api("GET", "/api/v1/sessions")
        admin_session = data["items"][0]["id"]
        cookie, csrf = self.login("viewer", "viewer-password")
        status, data, _ = self.call("GET", "/api/v1/sessions",
                                    None, cookie, csrf)
        self.assertEqual(status, 200, data)
        self.assertEqual([i["username"] for i in data["items"]], ["viewer"])
        status, _data, _ = self.call(
            "DELETE", f"/api/v1/sessions/{admin_session}", None,
            cookie, csrf)
        self.assertEqual(status, 404)
        # Revoking own current session is allowed and flagged.
        own = data["items"][0]["id"]
        status, data, _ = self.call(
            "DELETE", f"/api/v1/sessions/{own}", None, cookie, csrf)
        self.assertEqual(status, 200, data)
        self.assertTrue(data["current"])


class TestAlertCenter(V070Base):
    def test_send_alert_records_without_webhook(self):
        self.assertFalse(alerts.send_alert(
            self.db, "quota_warning", "ali at 80%", {"percent": 80}))
        status, data, _ = self.api("GET", "/api/v1/alerts")
        self.assertEqual(status, 200, data)
        self.assertEqual(data["unread_count"], 1)
        item = data["items"][0]
        self.assertEqual(item["kind"], "quota_warning")
        self.assertFalse(item["read"])
        status, data, _ = self.api("GET", "/api/v1/dashboard")
        self.assertEqual(data["unread_alerts"], 1)

    def test_read_one_read_all_and_unread_filter(self):
        for i in range(3):
            alerts.record_event(self.db, "test", f"event {i}")
        status, data, _ = self.api("GET", "/api/v1/alerts?unread=1")
        self.assertEqual(len(data["items"]), 3)
        first = data["items"][0]["id"]
        status, data, _ = self.api("POST", f"/api/v1/alerts/{first}/read")
        self.assertEqual(status, 200, data)
        self.assertEqual(data["unread_count"], 2)
        status, _data, _ = self.api("POST", "/api/v1/alerts/99999/read")
        self.assertEqual(status, 404)
        status, data, _ = self.api("POST", "/api/v1/alerts/read-all")
        self.assertEqual(data["updated"], 2)
        status, data, _ = self.api("GET", "/api/v1/alerts?unread=1")
        self.assertEqual(data["items"], [])
        self.assertEqual(data["unread_count"], 0)


class TestAnalyticsExtras(V070Base):
    def seed_queries(self):
        now = time.time()
        rows = [
            (now - 60, "example.com", 0), (now - 120, "example.com", 1),
            (now - 180, "example.com", 0), (now - 240, "ads.test", 1),
            (now - 90000, "old.test", 0),  # outside 24h
        ]
        for ts, qname, blocked in rows:
            self.db.execute(
                "INSERT INTO query_log(ts,client_ip,qname,qtype,result,"
                "latency_ms,blocked) VALUES(?,?,?,?,?,?,?)",
                (ts, "8.8.8.8", qname, "A", "OK", 5, blocked))

    def test_top_domains(self):
        self.seed_queries()
        status, data, _ = self.api(
            "GET", "/api/v1/analytics/top-domains?hours=24&limit=10")
        self.assertEqual(status, 200, data)
        self.assertEqual(data["items"][0],
                         {"domain": "example.com", "count": 3,
                          "blocked": 1})
        self.assertNotIn("old.test",
                         [i["domain"] for i in data["items"]])

    def test_heatmap_shape_and_counts(self):
        self.seed_queries()
        status, data, _ = self.api("GET", "/api/v1/analytics/heatmap?days=7")
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["matrix"]), 7)
        self.assertTrue(all(len(row) == 24 for row in data["matrix"]))
        self.assertEqual(len(data["dates"]), 7)
        total = sum(sum(row) for row in data["matrix"])
        self.assertEqual(total, 5)
        hour = datetime.datetime.now().hour
        self.assertGreaterEqual(data["matrix"][6][hour], 4)

    def test_cache_and_upstream_history(self):
        resolver = self.app.engine.resolver
        resolver.cache.put("example.com", "A", b"packet", 60)
        resolver.cache.get("example.com", "A")
        resolver.cache.get("missing.test", "A")
        status, data, _ = self.api("GET", "/api/v1/system/cache")
        self.assertEqual(status, 200, data)
        self.assertGreaterEqual(data["entries"], 1)
        self.assertGreaterEqual(data["hits"], 1)
        self.assertGreaterEqual(data["misses"], 1)
        self.assertIn("hit_rate", data)
        resolver._record_upstream("1.1.1.1", True, 12.5)
        resolver._record_upstream("8.8.8.8", False)
        status, data, _ = self.api("GET", "/api/v1/upstreams/history")
        self.assertEqual(status, 200, data)
        last = data["items"][-2:]
        self.assertEqual(last[0]["upstream"], "1.1.1.1")
        self.assertEqual(last[0]["latency_ms"], 12.5)
        self.assertTrue(last[0]["ok"])
        self.assertFalse(last[1]["ok"])
        self.assertIsNone(last[1]["latency_ms"])


class TestAutoBackup(V070Base):
    def test_run_list_download_and_retention(self):
        self.db.set_setting("auto_backup_keep", "2")
        names = []
        for _ in range(3):
            status, data, _ = self.api("POST", "/api/v1/backup/auto/run")
            self.assertEqual(status, 201, data)
            names.append(data["item"]["name"])
            time.sleep(0.01)
        status, data, _ = self.api("GET", "/api/v1/backup/auto")
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["items"]), 2)  # retention pruned oldest
        self.assertEqual(data["auto_backup_keep"], 2)
        newest = data["items"][0]["name"]
        status, payload, _ = self.api(
            "GET", f"/api/v1/backup/auto/{newest}")
        self.assertEqual(status, 200)
        self.assertEqual(payload["format"], "giksdns-backup")
        # The file really sits beside the DB.
        self.assertTrue(os.path.isfile(os.path.join(
            os.path.dirname(self.db_path), "backups", newest)))

    def test_download_traversal_safe_and_admin_only(self):
        item = run_auto_backup(self.db)
        for name in ("..%2F..%2Fgiksdns.db", "giksdns-auto-../../etc.json",
                     "evil.json"):
            status, _data, _ = self.api(
                "GET", f"/api/v1/backup/auto/{name}")
            self.assertIn(status, (404, 400))
        cookie, csrf = self.login("viewer", "viewer-password")
        status, _data, _ = self.call(
            "GET", "/api/v1/backup/auto", None, cookie, csrf)
        self.assertEqual(status, 403)
        status, _data, _ = self.call(
            "GET", f"/api/v1/backup/auto/{item['name']}", None,
            cookie, csrf)
        self.assertEqual(status, 403)
        self.assertTrue(list_auto_backups(self.db))

    def test_settings_validation(self):
        status, data, _ = self.api("PUT", "/api/v1/settings",
                                   {"auto_backup_hours": 0,
                                    "auto_backup_keep": 3})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["auto_backup_hours"], 0)
        self.assertEqual(data["auto_backup_keep"], 3)
        for body in ({"auto_backup_hours": -1},
                     {"auto_backup_keep": 0},
                     {"auto_backup_keep": 101}):
            status, _data, _ = self.api("PUT", "/api/v1/settings", body)
            self.assertEqual(status, 422, body)


class TestExpiringSubscribers(V070Base):
    def test_dashboard_expiring_within_7_days(self):
        now = time.time()
        self.add_subscriber("soon", expires_at=now + 3 * 86400 + 3600)
        self.add_subscriber("later", expires_at=now + 30 * 86400)
        self.add_subscriber("never", expires_at=None)
        self.add_subscriber("gone", expires_at=now - 3600)
        status, data, _ = self.api("GET", "/api/v1/dashboard")
        self.assertEqual(status, 200, data)
        expiring = data["expiring_subscribers"]
        self.assertEqual([e["username"] for e in expiring], ["soon"])
        self.assertEqual(expiring[0]["days_left"], 3)


if __name__ == "__main__":
    unittest.main()
