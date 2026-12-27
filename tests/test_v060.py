"""v0.6.0 tests: per-subscriber traffic quota (routed SNI bytes),
enforcement in SmartDNS + SNI relay, portal/analytics, alerts, backup."""
import http.client
import json
import os
import socket
import sqlite3
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import alerts, auth, dns_wire
from app.api import App, serve
from app.db import Database
from app.dns_server import DNSEngine
from app.smartdns import GB_BYTES
from app.sni_proxy import SNIProxy, relay

PUBLIC_IP = "203.0.113.10"
SUB_IP = "198.51.100.9"
TINY_GB = 1000 / GB_BYTES  # 1000-byte limit


def make_db():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    return Database(tmp.name)


def a_packet(query_packet, ip="192.0.2.1"):
    q = dns_wire.parse_query(query_packet)
    return dns_wire.build_response(
        q, 0, [(q.questions[0].name, {"type": "A", "content": ip,
                                       "ttl": 60})])


def add_subscriber(db, username="ali", ip=SUB_IP, limit_gb=0, period=30,
                   reset_at=0):
    sub_id = db.execute(
        "INSERT INTO subscribers(username,password_hash,name,enabled,"
        "max_ips,created_at,traffic_limit_gb,traffic_period_days,"
        "traffic_reset_at) VALUES(?,?,?,?,?,?,?,?,?)",
        (username, auth.hash_password("subscriber-password"), username,
         1, 3, time.time(), limit_gb, period, reset_at))
    if ip:
        db.execute(
            "INSERT INTO subscriber_ips(subscriber_id,ip,created_at,"
            "last_seen) VALUES(?,?,?,?)", (sub_id, ip, time.time(),
                                           time.time()))
    return sub_id


def seed_usage(db, ip, total_bytes, ts=None):
    db.execute(
        "INSERT INTO sni_log(ts,client_ip,domain,bytes_up,bytes_down,"
        "duration_ms,result) VALUES(?,?,?,?,?,?,?)",
        (time.time() if ts is None else ts, ip, "api.openai.com",
         total_bytes // 2, total_bytes - total_bytes // 2, 10, "relayed"))


class QuotaBase(unittest.TestCase):
    def setUp(self):
        self._old_public = os.environ.get("GIKSDNS_PUBLIC_IP")
        os.environ["GIKSDNS_PUBLIC_IP"] = PUBLIC_IP
        self.db = make_db()
        self.engine = DNSEngine(self.db)
        self.engine.resolver.forward = lambda packet, ups, timeout=2.5, query=None: \
            a_packet(packet, "192.0.2.1")
        self.smart = self.engine.resolver.smart

    def tearDown(self):
        if self._old_public is None:
            os.environ.pop("GIKSDNS_PUBLIC_IP", None)
        else:
            os.environ["GIKSDNS_PUBLIC_IP"] = self._old_public

    def query(self, name, client_ip=SUB_IP):
        packet = dns_wire.build_query_packet(name, "A", txid=7)
        response = self.engine.handle(packet, client_ip, "udp")
        return dns_wire.parse_response_meta(response)


class TestQuotaMath(QuotaBase):
    def test_unlimited_view(self):
        sub_id = add_subscriber(self.db)
        seed_usage(self.db, SUB_IP, 5000)
        view = self.smart.quota_view(self.db.query_one(
            "SELECT * FROM subscribers WHERE id=?", (sub_id,)))
        self.assertEqual(view["traffic_used_bytes"], 5000)
        self.assertIsNone(view["traffic_remaining_bytes"])
        self.assertIsNone(view["traffic_percent"])
        self.assertFalse(view["quota_exceeded"])

    def test_window_period_and_reset(self):
        now = time.time()
        sub_id = add_subscriber(self.db, limit_gb=TINY_GB, period=30,
                                reset_at=now - 3600)
        seed_usage(self.db, SUB_IP, 900, ts=now - 7200)   # before reset
        seed_usage(self.db, SUB_IP, 400, ts=now - 60)     # counts
        seed_usage(self.db, "198.51.100.99", 99999, ts=now - 60)  # other IP
        row = self.db.query_one("SELECT * FROM subscribers WHERE id=?",
                                (sub_id,))
        view = self.smart.quota_view(row, now=now)
        self.assertEqual(view["traffic_used_bytes"], 400)
        self.assertEqual(view["traffic_remaining_bytes"], 600)
        self.assertEqual(view["traffic_percent"], 40.0)
        self.assertFalse(view["quota_exceeded"])
        # Rolling period: usage older than period_days drops out.
        self.db.execute(
            "UPDATE subscribers SET traffic_reset_at=0,"
            " traffic_period_days=1 WHERE id=?", (sub_id,))
        row = self.db.query_one("SELECT * FROM subscribers WHERE id=?",
                                (sub_id,))
        # Reset cleared: both seeds are inside the 1-day window.
        self.assertEqual(
            self.smart.traffic_used_bytes(sub_id, row, now=now), 1300)
        self.assertTrue(self.smart.quota_view(row, now=now)
                        ["quota_exceeded"])
        seed_usage(self.db, SUB_IP, 700, ts=now - 30)
        self.assertTrue(self.smart.quota_view(row, now=now)
                        ["quota_exceeded"])

    def test_top_traffic_users(self):
        add_subscriber(self.db, "ali", SUB_IP)
        add_subscriber(self.db, "sara", "198.51.100.10")
        seed_usage(self.db, SUB_IP, 3000)
        seed_usage(self.db, "198.51.100.10", 1000)
        seed_usage(self.db, SUB_IP, 99999, ts=time.time() - 40 * 86400)
        top = self.smart.top_traffic_users(30)
        self.assertEqual([(t["username"], t["bytes"]) for t in top],
                         [("ali", 3000), ("sara", 1000)])


class TestSmartGate(QuotaBase):
    def test_over_quota_gets_normal_answer_not_smart(self):
        add_subscriber(self.db, limit_gb=TINY_GB)
        _r, _c, _t, answers = self.query("api.openai.com")
        self.assertEqual(answers[0]["content"], PUBLIC_IP)  # smart
        seed_usage(self.db, SUB_IP, 1500)
        self.smart.invalidate_quota()
        _r, _c, _t, answers = self.query("api.openai.com")
        self.assertEqual(answers[0]["content"], "192.0.2.1")  # upstream
        # Normal DNS still resolves for other domains too.
        _r, _c, _t, answers = self.query("example.org")
        self.assertEqual(answers[0]["content"], "192.0.2.1")
        # Result label is not SMART in the log.
        row = self.db.query_one(
            "SELECT result FROM query_log WHERE qname='api.openai.com'"
            " ORDER BY id DESC LIMIT 1")
        self.assertNotEqual(row["result"], "SMART")


class FakeOrigin:
    def __init__(self, payload=b"ORIGIN", read_bytes=0):
        self.payload = payload
        self.read_bytes = read_bytes
        self.received = b""
        self.sock = socket.socket()
        self.sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.sock.bind(("127.0.0.1", 0))
        self.sock.listen(1)
        self.port = self.sock.getsockname()[1]
        self.thread = threading.Thread(target=self._run, daemon=True)
        self.thread.start()

    def _run(self):
        try:
            conn, _ = self.sock.accept()
            conn.settimeout(5)
            while len(self.received) < self.read_bytes:
                chunk = conn.recv(65536)
                if not chunk:
                    break
                self.received += chunk
            if self.payload:
                conn.sendall(self.payload)
            conn.close()
        except OSError:
            pass
        finally:
            self.sock.close()


class TestSniQuota(QuotaBase):
    def make_proxy(self, origin_port):
        proxy = SNIProxy(
            self.db, resolver=self.engine.resolver,
            panel_domain="panel.example.com", caddy_host="127.0.0.1",
            caddy_https_port=origin_port, caddy_http_port=origin_port,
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

    def last_sni(self):
        for _ in range(50):
            row = self.db.query_one(
                "SELECT * FROM sni_log WHERE result='quota_exceeded'"
                " ORDER BY id DESC LIMIT 1")
            if row:
                return row
            time.sleep(0.1)
        return None

    def test_http_relay_refused_over_quota(self):
        # Client addr is 127.0.0.1 in these socket tests.
        add_subscriber(self.db, ip="127.0.0.1", limit_gb=TINY_GB)
        seed_usage(self.db, "127.0.0.1", 2000)
        origin = FakeOrigin(b"HTTP-ORIGIN")
        proxy = self.make_proxy(origin.port)
        request = b"GET / HTTP/1.1\r\nHost: api.openai.com\r\n\r\n"
        data = self.exchange(proxy.http_port, request)
        self.assertIn(b"403", data)
        self.assertNotIn(b"HTTP-ORIGIN", data)
        row = self.last_sni()
        self.assertIsNotNone(row)
        self.assertEqual(row["domain"], "api.openai.com")

    def test_mid_relay_cut(self):
        add_subscriber(self.db, ip="127.0.0.1", limit_gb=TINY_GB)
        # 900 of 1000 used; origin sends 5000 bytes -> cut mid-relay.
        seed_usage(self.db, "127.0.0.1", 900)
        request = b"GET / HTTP/1.1\r\nHost: api.openai.com\r\n\r\n"
        origin = FakeOrigin(b"X" * 5000, read_bytes=len(request))
        proxy = self.make_proxy(origin.port)
        data = self.exchange(proxy.http_port, request)
        self.assertLess(len(data), 5000)
        row = self.last_sni()
        self.assertIsNotNone(row)
        self.assertGreater(row["bytes_down"], 0)

    def test_relay_quota_check_unit(self):
        left, right = socket.socketpair()
        info = {}
        right.sendall(b"hello world")
        right.shutdown(socket.SHUT_WR)
        up, down = relay(left, right, b"",
                         quota_check=lambda u, d: u + d < 5, info=info)
        self.assertTrue(info.get("quota_cut"))
        left.close()
        right.close()


class TestQuotaAlerts(QuotaBase):
    def test_warning_then_exceeded_once_per_period(self):
        self.db.set_setting("alert_webhook_url", "https://example.com/hook")
        sub_id = add_subscriber(self.db, limit_gb=TINY_GB)
        sent = []
        with mock.patch.object(alerts, "post_webhook",
                               side_effect=lambda url, payload, timeout=5:
                               sent.append(payload) or
                               {"ok": True, "status": 200, "error": None}):
            seed_usage(self.db, SUB_IP, 850)  # 85%
            row = self.db.query_one(
                "SELECT * FROM subscribers WHERE id=?", (sub_id,))
            self.smart.quota_view(row)
            self.smart.quota_view(self.db.query_one(
                "SELECT * FROM subscribers WHERE id=?", (sub_id,)))
            time.sleep(0.3)
            self.assertEqual([p["event"] for p in sent], ["quota_warning"])
            seed_usage(self.db, SUB_IP, 300)  # 115%
            self.smart.quota_view(self.db.query_one(
                "SELECT * FROM subscribers WHERE id=?", (sub_id,)))
            self.smart.quota_view(self.db.query_one(
                "SELECT * FROM subscribers WHERE id=?", (sub_id,)))
            time.sleep(0.3)
            self.assertEqual([p["event"] for p in sent],
                             ["quota_warning", "quota_exceeded"])
            self.assertEqual(sent[1]["username"], "ali")
        row = self.db.query_one("SELECT * FROM subscribers WHERE id=?",
                                (sub_id,))
        self.assertGreater(row["traffic_alerted_at"], 0)
        self.assertGreater(row["traffic_warned_at"], 0)


class TestMigrationAndBackup(unittest.TestCase):
    def test_old_db_migrates_and_backup_roundtrip(self):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        conn = sqlite3.connect(tmp.name)
        conn.executescript("""
            CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
            CREATE TABLE subscribers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
                name TEXT, enabled INTEGER NOT NULL DEFAULT 1,
                expires_at REAL, max_ips INTEGER NOT NULL DEFAULT 3,
                note TEXT, created_at REAL NOT NULL);
            INSERT INTO subscribers(username,password_hash,created_at)
            VALUES('old','x',0);
        """)
        conn.commit()
        conn.close()
        db = Database(tmp.name)
        row = db.query_one("SELECT * FROM subscribers WHERE username='old'")
        self.assertEqual(row["traffic_limit_gb"], 0)
        self.assertEqual(row["traffic_period_days"], 30)
        self.assertEqual(row["traffic_reset_at"], 0)
        # Idempotent second init.
        db.init_schema()
        db.execute("UPDATE subscribers SET traffic_limit_gb=12.5,"
                   " traffic_period_days=7, password_hash=? "
                   "WHERE username='old'",
                   (auth.hash_password("sub-password"),))
        db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        backup = db.export_backup()
        self.assertEqual(backup["subscribers"][0]["traffic_limit_gb"], 12.5)
        db2 = make_db()
        db2.import_backup(backup)
        row2 = db2.query_one(
            "SELECT * FROM subscribers WHERE username='old'")
        self.assertEqual(row2["traffic_limit_gb"], 12.5)
        self.assertEqual(row2["traffic_period_days"], 7)


class TestApiQuota(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._old_public = os.environ.get("GIKSDNS_PUBLIC_IP")
        os.environ["GIKSDNS_PUBLIC_IP"] = PUBLIC_IP
        cls.db = make_db()
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "test-secret", static_dir)
        cls.app.engine.resolver.forward = lambda packet, ups, timeout=2.5, query=None: \
            a_packet(packet)
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever,
                         daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        if cls._old_public is None:
            os.environ.pop("GIKSDNS_PUBLIC_IP", None)
        else:
            os.environ["GIKSDNS_PUBLIC_IP"] = cls._old_public

    def setUp(self):
        for table in ("subscribers", "subscriber_ips", "sni_log",
                      "query_log", "portal_sessions"):
            self.db.execute(f"DELETE FROM {table}")
        self.db.set_setting("alert_webhook_url", "")
        self.app.engine.resolver.invalidate_policies()
        self.cookie, self.csrf = self.login()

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
        set_cookie = resp.getheader("Set-Cookie") or ""
        conn.close()
        try:
            data = json.loads(raw)
        except (json.JSONDecodeError, UnicodeDecodeError):
            data = raw.decode("utf-8", "replace")
        return resp.status, data, set_cookie

    def login(self):
        status, data, cookies = self.call(
            "POST", "/api/v1/auth/login",
            {"username": "admin", "password": "admin-password"})
        self.assertEqual(status, 200, data)
        cookie = next(part.strip().split(";")[0]
                      for part in cookies.split(",")
                      if "giksdns_session=" in part)
        return cookie, data["csrf_token"]

    def api(self, method, path, body=None):
        return self.call(method, path, body, self.cookie, self.csrf)

    def test_create_update_reset_and_validation(self):
        status, sub, _ = self.api("POST", "/api/v1/subscribers", {
            "username": "ali", "password": "subscriber-password",
            "traffic_limit_gb": 0.001, "traffic_period_days": 7})
        self.assertEqual(status, 201, sub)
        self.assertEqual(sub["traffic_limit_gb"], 0.001)
        self.assertEqual(sub["traffic_period_days"], 7)
        self.assertEqual(sub["traffic_used_bytes"], 0)
        self.assertFalse(sub["quota_exceeded"])
        self.assertGreater(sub["traffic_remaining_bytes"], 0)

        self.db.execute(
            "INSERT INTO subscriber_ips(subscriber_id,ip,created_at)"
            " VALUES(?,?,?)", (sub["id"], SUB_IP, time.time()))
        seed_usage(self.db, SUB_IP, 2000000)  # > 0.001 GiB
        status, items, _ = self.api("GET", "/api/v1/subscribers")
        row = items["items"][0]
        self.assertTrue(row["quota_exceeded"])
        self.assertGreater(row["traffic_percent"], 100)
        self.assertEqual(row["traffic_remaining_bytes"], 0)

        # Partial PUT keeps quota; explicit PUT changes it.
        status, upd, _ = self.api("PUT", f"/api/v1/subscribers/{sub['id']}",
                                  {"enabled": True})
        self.assertEqual(upd["traffic_limit_gb"], 0.001)
        status, upd, _ = self.api("PUT", f"/api/v1/subscribers/{sub['id']}",
                                  {"traffic_limit_gb": 0,
                                   "traffic_period_days": 30})
        self.assertEqual(status, 200, upd)
        self.assertIsNone(upd["traffic_percent"])
        self.assertFalse(upd["quota_exceeded"])

        # Reset zeroes usage for a limited subscriber.
        self.api("PUT", f"/api/v1/subscribers/{sub['id']}",
                 {"traffic_limit_gb": 0.001})
        status, reset, _ = self.api(
            "POST", f"/api/v1/subscribers/{sub['id']}/traffic/reset", {})
        self.assertEqual(status, 200, reset)
        self.assertEqual(reset["traffic_used_bytes"], 0)
        self.assertFalse(reset["quota_exceeded"])
        self.assertGreater(reset["traffic_reset_at"], 0)

        for bad in ({"traffic_limit_gb": -1},
                    {"traffic_limit_gb": 100001},
                    {"traffic_limit_gb": "lots"},
                    {"traffic_limit_gb": True},
                    {"traffic_period_days": 0},
                    {"traffic_period_days": 366},
                    {"traffic_period_days": 1.5}):
            status, err, _ = self.api(
                "PUT", f"/api/v1/subscribers/{sub['id']}", bad)
            self.assertEqual(status, 422, (bad, err))
        status, err, _ = self.api("POST", "/api/v1/subscribers", {
            "username": "bad", "password": "subscriber-password",
            "traffic_limit_gb": -5})
        self.assertEqual(status, 422, err)

    def test_portal_usage_status_and_analytics(self):
        status, sub, _ = self.api("POST", "/api/v1/subscribers", {
            "username": "ali", "password": "subscriber-password",
            "traffic_limit_gb": 1, "traffic_period_days": 30})
        self.assertEqual(status, 201, sub)
        self.db.execute(
            "INSERT INTO subscriber_ips(subscriber_id,ip,created_at)"
            " VALUES(?,?,?)", (sub["id"], SUB_IP, time.time()))
        seed_usage(self.db, SUB_IP, 123456)
        status, _data, cookies = self.call(
            "POST", "/api/v1/portal/login",
            {"username": "ali", "password": "subscriber-password"},
            headers={"X-Forwarded-For": SUB_IP})
        self.assertEqual(status, 200, _data)
        portal = cookies.split(";")[0]
        for path in ("/api/v1/portal/api/usage", "/api/v1/portal/status",
                     "/api/v1/portal/me"):
            status, data, _ = self.call(
                "GET", path, cookie=portal,
                headers={"X-Forwarded-For": SUB_IP})
            self.assertEqual(status, 200, (path, data))
            self.assertEqual(data["quota"]["limit_gb"], 1)
            self.assertEqual(data["quota"]["used_bytes"], 123456)
            self.assertFalse(data["quota"]["exceeded"])
            self.assertGreater(data["quota"]["remaining_bytes"], 0)
        status, analytics, _ = self.api("GET", "/api/v1/analytics?hours=24")
        self.assertEqual(status, 200, analytics)
        self.assertEqual(analytics["top_traffic_users"][0]["username"],
                         "ali")
        self.assertEqual(analytics["top_traffic_users"][0]["bytes"], 123456)
        status, dash, _ = self.api("GET", "/api/v1/dashboard")
        self.assertEqual(status, 200, dash)
        self.assertEqual(dash["top_traffic_users"][0]["bytes"], 123456)


if __name__ == "__main__":
    unittest.main()
