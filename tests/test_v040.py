"""v0.4.0 tests: rewrites, subscriber policy, named clients, system
resources/update-check, alert webhook, retention/history, portal usage,
backup/migration of the new tables."""
import http.client
import json
import os
import pathlib
import sqlite3
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import alerts, auth, dns_wire, health
from app.api import App, classify_query, serve
from app.db import Database
from app.dns_server import DNSEngine
from app.resolver import POLICY_CATEGORIES, safe_search_target

SUB_IP = "203.0.113.7"


def answers_of(packet):
    _rcode, _an, _ttl, answers = dns_wire.parse_response_meta(packet)
    return answers


class V040Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        cls.db_path = tmp.name
        cls.db = Database(tmp.name)
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        cls.sub_id = cls.db.execute(
            "INSERT INTO subscribers(username,password_hash,name,enabled,"
            "max_ips,created_at) VALUES(?,?,?,?,?,?)",
            ("rayan-user", auth.hash_password("sub-password"), "Rayan U",
             1, 3, time.time()))
        cls.db.execute(
            "INSERT INTO subscriber_ips(subscriber_id,ip,created_at)"
            " VALUES(?,?,?)", (cls.sub_id, SUB_IP, time.time()))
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
        for table in ("query_log", "sni_log", "audit_log", "rewrites",
                      "subscriber_policies", "client_names"):
            self.db.execute(f"DELETE FROM {table}")
        self.db.set_setting("alert_webhook_url", "")
        self.db.set_setting("log_retention_days", "30")
        self.db.set_setting("access_mode", "public")
        self.app.engine.resolver.invalidate_rewrites()
        self.app.engine.resolver.invalidate_policies()
        self.app.engine.resolver.cache.clear()
        self.app.update_cache = None
        self.cookie, self.csrf = self.login()

    # -- helpers -------------------------------------------------------------
    def call(self, method, path, body=None, cookie=None, csrf=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        headers = {"Content-Type": "application/json"}
        if cookie:
            headers["Cookie"] = cookie
        if csrf:
            headers["X-CSRF-Token"] = csrf
        conn.request(method, path,
                     json.dumps(body) if body is not None else None, headers)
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
        cookie = next(
            part.strip().split(";")[0] for part in cookies.split(",")
            if "giksdns_session=" in part)
        return cookie, data["csrf_token"]

    def api(self, method, path, body=None):
        return self.call(method, path, body, self.cookie, self.csrf)

    def dns(self, qname, qtype="A", client_ip=SUB_IP):
        packet = dns_wire.build_query_packet(qname, qtype, txid=0x4242)
        return self.app.engine.handle(packet, client_ip)

    def set_policy(self, **policy):
        status, data, _ = self.api(
            "PUT", f"/api/v1/subscribers/{self.sub_id}/policy", policy)
        self.assertEqual(status, 200, data)
        return data["policy"]


class TestRewrites(V040Base):
    def test_crud_and_validation(self):
        status, data, _ = self.api("POST", "/api/v1/rewrites", {
            "domain": "Nas.Home", "answer": "192.168.1.10", "qtype": "A",
            "note": "home nas"})
        self.assertEqual(status, 201, data)
        self.assertEqual(data["domain"], "nas.home")
        self.assertTrue(data["enabled"])
        rid = data["id"]
        status, data, _ = self.api("GET", "/api/v1/rewrites")
        self.assertEqual([r["id"] for r in data["items"]], [rid])
        for bad in ({"domain": "x.example", "answer": "999.1.1.1",
                     "qtype": "A"},
                    {"domain": "x.example", "answer": "1.2.3.4",
                     "qtype": "AAAA"},
                    {"domain": "x.example", "answer": "bad host",
                     "qtype": "CNAME"},
                    {"domain": "not a domain", "answer": "1.2.3.4",
                     "qtype": "A"},
                    {"domain": "x.example", "answer": "1.2.3.4",
                     "qtype": "TXT"}):
            status, data, _ = self.api("POST", "/api/v1/rewrites", bad)
            self.assertEqual(status, 422, (bad, data))
        status, data, _ = self.api("PUT", f"/api/v1/rewrites/{rid}",
                                   {"enabled": False})
        self.assertEqual(status, 200, data)
        self.assertFalse(data["enabled"])
        status, _data, _ = self.api("DELETE", f"/api/v1/rewrites/{rid}")
        self.assertEqual(status, 200)
        status, _data, _ = self.api("DELETE", f"/api/v1/rewrites/{rid}")
        self.assertEqual(status, 404)

    def test_engine_suffix_cname_and_disabled(self):
        self.api("POST", "/api/v1/rewrites", {
            "domain": "home.example", "answer": "192.168.1.10",
            "qtype": "A"})
        self.api("POST", "/api/v1/rewrites", {
            "domain": "alias.example", "answer": "target.example",
            "qtype": "CNAME"})
        self.api("POST", "/api/v1/rewrites", {
            "domain": "off.example", "answer": "192.168.1.11",
            "qtype": "A", "enabled": False})
        # Exact + subdomain suffix match.
        for name in ("home.example", "nas.home.example"):
            answers = answers_of(self.dns(name))
            self.assertEqual([(a["type"], a["content"]) for a in answers],
                             [("A", "192.168.1.10")], name)
        row = self.db.query_one(
            "SELECT * FROM query_log ORDER BY id DESC LIMIT 1")
        self.assertEqual(row["result"], "REWRITE")
        self.assertEqual(classify_query(row), "normal")
        # CNAME rewrite answers A and AAAA queries too.
        for qtype in ("A", "AAAA", "CNAME"):
            answers = answers_of(self.dns("www.alias.example", qtype))
            self.assertEqual([(a["type"], a["content"]) for a in answers],
                             [("CNAME", "target.example")], qtype)
        # Disabled rewrite does not answer (falls through to upstream,
        # which fails in the sandbox -> SERVFAIL, never the rewrite IP).
        answers = answers_of(self.dns("off.example"))
        self.assertNotIn("192.168.1.11", [a["content"] for a in answers])


class TestSubscriberPolicy(V040Base):
    def test_policy_in_subscriber_list_and_put_validation(self):
        status, data, _ = self.api("GET", "/api/v1/subscribers")
        self.assertEqual(status, 200)
        self.assertEqual(data["items"][0]["policy"], {
            "block_categories": [], "safe_search": False,
            "custom_block": [], "custom_allow": []})
        policy = self.set_policy(block_categories=["gambling", "adult"],
                                 safe_search=True,
                                 custom_block=["bad.example"],
                                 custom_allow=["ok.example"])
        self.assertEqual(policy["block_categories"], ["adult", "gambling"])
        self.assertTrue(policy["safe_search"])
        status, data, _ = self.api("GET", "/api/v1/subscribers")
        self.assertEqual(data["items"][0]["policy"], policy)
        status, data, _ = self.api(
            "PUT", f"/api/v1/subscribers/{self.sub_id}/policy",
            {"block_categories": ["nope"]})
        self.assertEqual(status, 422, data)
        status, data, _ = self.api(
            "PUT", f"/api/v1/subscribers/{self.sub_id}/policy",
            {"custom_block": ["not a domain"]})
        self.assertEqual(status, 422, data)
        status, _data, _ = self.api("PUT", "/api/v1/subscribers/9999/policy",
                                    {"safe_search": True})
        self.assertEqual(status, 404)

    def test_category_custom_and_allow_wins(self):
        self.set_policy(block_categories=["gambling"],
                        custom_block=["bad.example"],
                        custom_allow=["www.bet365.com"])
        # Category match (suffix) -> BLOCKED_POLICY, category blocked.
        self.dns("casino.betway.com")
        row = self.db.query_one(
            "SELECT * FROM query_log ORDER BY id DESC LIMIT 1")
        self.assertEqual((row["result"], row["blocked"]),
                         ("BLOCKED_POLICY", 1))
        self.assertEqual(classify_query(row), "blocked")
        # Custom block.
        self.dns("sub.bad.example")
        row = self.db.query_one(
            "SELECT * FROM query_log ORDER BY id DESC LIMIT 1")
        self.assertEqual(row["result"], "BLOCKED_POLICY")
        # custom_allow wins over the category block: not policy-blocked
        # (upstream may fail in sandbox, but result is not blocked).
        self.dns("www.bet365.com")
        row = self.db.query_one(
            "SELECT * FROM query_log ORDER BY id DESC LIMIT 1")
        self.assertNotEqual(row["result"], "BLOCKED_POLICY")
        self.assertEqual(row["blocked"], 0)
        # A different (unregistered) client is not policy-blocked.
        self.dns("casino.betway.com", client_ip="198.51.100.9")
        row = self.db.query_one(
            "SELECT * FROM query_log ORDER BY id DESC LIMIT 1")
        self.assertNotEqual(row["result"], "BLOCKED_POLICY")

    def test_safe_search(self):
        self.assertEqual(safe_search_target("www.google.com"),
                         "forcesafesearch.google.com")
        self.assertEqual(safe_search_target("google.co.uk"),
                         "forcesafesearch.google.com")
        self.assertIsNone(safe_search_target("mail.google.com"))
        self.assertIsNone(safe_search_target("googleapis.com"))
        self.set_policy(safe_search=True)
        for name, target in (("www.google.com",
                              "forcesafesearch.google.com"),
                             ("www.bing.com", "strict.bing.com"),
                             ("www.youtube.com", "restrict.youtube.com")):
            answers = answers_of(self.dns(name))
            self.assertEqual([(a["type"], a["content"]) for a in answers],
                             [("CNAME", target)], name)

    def test_category_catalog(self):
        self.assertEqual(set(POLICY_CATEGORIES),
                         {"ads", "gambling", "adult", "social", "gaming",
                          "streaming"})
        for key, domains in POLICY_CATEGORIES.items():
            self.assertGreaterEqual(len(domains), 15, key)


class TestNamedClients(V040Base):
    def test_name_crud_clients_and_enrichment(self):
        self.db.execute(
            "INSERT INTO query_log(ts,client_ip,qname,qtype,result,"
            "latency_ms,blocked,cache_hit,protocol) VALUES(?,?,?,?,?,?,?,?,?)",
            (time.time(), "198.51.100.9", "example.com", "A", "NOERROR",
             1.0, 0, 0, "udp"))
        status, data, _ = self.api(
            "PUT", "/api/v1/clients/198.51.100.9/name",
            {"name": "Living-room TV"})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["name"], "Living-room TV")
        status, data, _ = self.api("GET", "/api/v1/clients")
        by_ip = {c["ip"]: c for c in data["items"]}
        self.assertEqual(by_ip["198.51.100.9"]["name"], "Living-room TV")
        self.assertEqual(by_ip["198.51.100.9"]["queries"], 1)
        # Registered subscriber IP appears with username even pre-query.
        self.assertEqual(by_ip[SUB_IP]["username"], "rayan-user")
        # Enriched query rows carry client_name.
        status, data, _ = self.api("GET", "/api/v1/queries")
        self.assertEqual(data["items"][0]["client_name"], "Living-room TV")
        # Empty name deletes; bad IP is a 422.
        status, data, _ = self.api(
            "PUT", "/api/v1/clients/198.51.100.9/name", {"name": ""})
        self.assertEqual(status, 200)
        self.assertIsNone(data["name"])
        status, _data, _ = self.api(
            "PUT", "/api/v1/clients/not-an-ip/name", {"name": "x"})
        self.assertEqual(status, 422)


class TestSystem(V040Base):
    def test_resources_and_cache_flush(self):
        self.app.engine.resolver.cache.put("example.com", "A", b"x" * 20, 60)
        status, data, _ = self.api("GET", "/api/v1/system/resources")
        self.assertEqual(status, 200, data)
        for key in ("cpu_percent", "memory", "disk", "uptime_seconds",
                    "load_average", "version", "python", "db_size_bytes",
                    "query_log_rows", "cache_entries"):
            self.assertIn(key, data)
        self.assertEqual(data["version"], pathlib.Path("VERSION").read_text().strip())
        self.assertEqual(len(data["load_average"]), 3)
        self.assertGreater(data["memory"]["total_bytes"], 0)
        self.assertGreater(data["disk"]["total_bytes"], 0)
        self.assertGreater(data["db_size_bytes"], 0)
        self.assertEqual(data["cache_entries"], 1)
        status, data, _ = self.api("POST", "/api/v1/system/cache/flush", {})
        self.assertEqual((status, data["flushed"]), (200, 1))
        status, data, _ = self.api("GET", "/api/v1/system/resources")
        self.assertEqual(data["cache_entries"], 0)

    def test_update_check_cached_and_offline(self):
        class FakeResp:
            status = 200

            def read(self, _n=-1):
                return b"9.9.9\n"

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

        with mock.patch("app.api.urllib.request.urlopen",
                        return_value=FakeResp()) as urlopen:
            status, data, _ = self.api("GET", "/api/v1/system/update-check")
            self.assertEqual(status, 200, data)
            self.assertEqual(data, {"current": pathlib.Path("VERSION").read_text().strip(), "latest": "9.9.9",
                                    "update_available": True,
                                    "error": None})
            # Second call served from the 6h cache.
            self.api("GET", "/api/v1/system/update-check")
            self.assertEqual(urlopen.call_count, 1)
        self.app.update_cache = None
        with mock.patch("app.api.urllib.request.urlopen",
                        side_effect=urllib.error.URLError("offline")):
            status, data, _ = self.api("GET", "/api/v1/system/update-check")
            self.assertEqual(status, 200, data)
            self.assertIsNone(data["latest"])
            self.assertFalse(data["update_available"])
            self.assertIn("offline", data["error"])


class _WebhookSink(BaseHTTPRequestHandler):
    received = []

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        _WebhookSink.received.append(
            json.loads(self.rfile.read(length) or b"{}"))
        self.send_response(200)
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *args):
        pass


class TestAlerts(V040Base):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.sink = ThreadingHTTPServer(("127.0.0.1", 0), _WebhookSink)
        cls.sink_url = f"http://127.0.0.1:{cls.sink.server_address[1]}/hook"
        threading.Thread(target=cls.sink.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.sink.shutdown()
        super().tearDownClass()

    def setUp(self):
        super().setUp()
        _WebhookSink.received = []

    def wait_received(self, count=1):
        for _ in range(50):
            if len(_WebhookSink.received) >= count:
                return
            time.sleep(0.1)
        self.fail(f"webhook not received: {_WebhookSink.received}")

    def test_settings_validation_and_test_alert(self):
        status, data, _ = self.api("PUT", "/api/v1/settings",
                                   {"alert_webhook_url": "ftp://x.example"})
        self.assertEqual(status, 422, data)
        status, data, _ = self.api("POST", "/api/v1/settings/alert-test", {})
        self.assertEqual(status, 422, data)  # not configured yet
        status, data, _ = self.api(
            "PUT", "/api/v1/settings",
            {"alert_webhook_url": self.sink_url, "log_retention_days": 14})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["alert_webhook_url"], self.sink_url)
        self.assertEqual(data["log_retention_days"], 14)
        status, data, _ = self.api("POST", "/api/v1/settings/alert-test", {})
        self.assertEqual(status, 200, data)
        self.assertEqual(data, {"ok": True, "status": 200, "error": None})
        self.assertEqual(_WebhookSink.received[-1]["event"], "test")
        self.assertIn("text", _WebhookSink.received[-1])
        self.assertIn("ts", _WebhookSink.received[-1])

    def test_failover_and_blocklist_failure_fire_webhook(self):
        self.db.set_setting("alert_webhook_url", self.sink_url)
        game_id = self.db.execute(
            "INSERT INTO game_servers(name,game_type,ip,port,backup_ip,"
            "fail_count,current_ip,created_at) VALUES(?,?,?,?,?,?,?,?)",
            ("mc", "generic", "127.0.0.1", 1, "127.0.0.2",
             health.FAIL_THRESHOLD - 1, "127.0.0.1", time.time()))
        server = self.db.query_one(
            "SELECT * FROM game_servers WHERE id=?", (game_id,))
        with mock.patch.object(health, "tcp_check",
                               return_value=(False, None)), \
                mock.patch.object(health, "udp_check",
                                  return_value=(False, None)):
            health.check_server(self.db, server)
        self.wait_received(1)
        self.assertEqual(_WebhookSink.received[-1]["event"], "game_failover")
        self.db.execute("DELETE FROM game_servers WHERE id=?", (game_id,))
        # Blocklist refresh failure (all URLs fail) also alerts, and the
        # refresh itself reports instead of raising.
        self.db.set_setting("blocklist_urls", "https://invalid.example/list")
        result = self.app.engine.resolver.refresh_blocklist(
            fetch=lambda url: (_ for _ in ()).throw(OSError("boom")))
        self.assertFalse(result["updated"])
        self.assertTrue(result["errors"])
        self.wait_received(2)
        self.assertEqual(_WebhookSink.received[-1]["event"],
                         "blocklist_refresh_failed")

    def test_no_url_no_alert(self):
        self.assertFalse(alerts.send_alert(self.db, "test", "hi"))
        with self.assertRaises(ValueError):
            alerts.validate_webhook_url("javascript:alert(1)")


class TestRetentionHistory(V040Base):
    def log_at(self, ts, result="NOERROR", blocked=0, cache_hit=0):
        self.db.execute(
            "INSERT INTO query_log(ts,client_ip,qname,qtype,result,"
            "latency_ms,blocked,cache_hit,protocol) VALUES(?,?,?,?,?,?,?,?,?)",
            (ts, SUB_IP, "example.com", "A", result, 1.0, blocked,
             cache_hit, "udp"))

    def test_prune_and_history(self):
        now = time.time()
        self.log_at(now - 40 * 86400)
        self.log_at(now - 3600, result="BLOCKED_POLICY", blocked=1)
        self.log_at(now - 1800, result="WHITELIST_REFUSED")
        self.log_at(now - 900, result="SMART")
        self.log_at(now - 60, result="CACHE", cache_hit=1)
        self.db.execute(
            "INSERT INTO sni_log(ts,client_ip,domain,result) VALUES(?,?,?,?)",
            (now - 40 * 86400, SUB_IP, "example.com", "relayed"))
        self.db.execute(
            "INSERT INTO audit_log(ts,action) VALUES(?,?)",
            (now - 40 * 86400, "old"))
        counts = self.db.prune_old_logs()  # default 30 days
        self.assertEqual(counts, {"query_log": 1, "sni_log": 1,
                                  "audit_log": 1, "health_history": 0})
        # 0 = forever.
        self.log_at(now - 400 * 86400)
        self.assertEqual(self.db.prune_old_logs(0)["query_log"], 0)
        self.db.execute("DELETE FROM query_log WHERE ts<?", (now - 86400,))
        status, data, _ = self.api(
            "GET", "/api/v1/analytics/history?days=7")
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["items"]), 7 * 24)
        totals = {k: sum(i[k] for i in data["items"])
                  for k in ("total", "blocked", "refused", "smart", "cache")}
        self.assertEqual(totals, {"total": 4, "blocked": 1, "refused": 1,
                                  "smart": 1, "cache": 1})
        # days capped at 30.
        status, data, _ = self.api(
            "GET", "/api/v1/analytics/history?days=999")
        self.assertEqual(len(data["items"]), 30 * 24)


class TestPortalUsage(V040Base):
    def test_usage(self):
        now = time.time()
        for qname, blocked, ts in (("example.com", 0, now),
                                   ("example.com", 0, now - 60),
                                   ("ads.example", 1, now - 120),
                                   ("old.example", 0, now - 3 * 86400)):
            self.db.execute(
                "INSERT INTO query_log(ts,client_ip,qname,qtype,result,"
                "latency_ms,blocked,cache_hit,protocol)"
                " VALUES(?,?,?,?,?,?,?,?,?)",
                (ts, SUB_IP, qname, "A",
                 "BLOCKED" if blocked else "NOERROR", 1.0, blocked, 0,
                 "udp"))
        # Another client's queries must not leak in.
        self.db.execute(
            "INSERT INTO query_log(ts,client_ip,qname,qtype,result,"
            "latency_ms,blocked,cache_hit,protocol) VALUES(?,?,?,?,?,?,?,?,?)",
            (now, "198.51.100.9", "other.example", "A", "NOERROR", 1.0, 0,
             0, "udp"))
        status, data, cookies = self.call(
            "POST", "/api/v1/portal/login",
            {"username": "rayan-user", "password": "sub-password"})
        self.assertEqual(status, 200, data)
        cookie = next(
            part.strip().split(";")[0] for part in cookies.split(",")
            if "giksdns_portal=" in part)
        status, data, _ = self.call("GET", "/api/v1/portal/api/usage",
                                    cookie=cookie)
        self.assertEqual(status, 200, data)
        self.assertEqual(data["today"], {"queries": 3, "blocked": 1})
        self.assertEqual(len(data["last_7_days"]), 7)
        self.assertEqual(data["last_7_days"][-1]["queries"], 3)
        self.assertEqual(sum(d["queries"] for d in data["last_7_days"]), 4)
        self.assertEqual(data["top_domains"][0],
                         {"qname": "example.com", "count": 2})
        # Unauthenticated portal usage is refused.
        status, _data, _ = self.call("GET", "/api/v1/portal/api/usage")
        self.assertEqual(status, 401)


class TestMigrationBackup(unittest.TestCase):
    def test_existing_db_migrates_and_backup_roundtrip(self):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        # Simulate a pre-v0.4.0 database: no new tables/settings.
        conn = sqlite3.connect(tmp.name)
        conn.execute("CREATE TABLE settings (key TEXT PRIMARY KEY,"
                     " value TEXT NOT NULL)")
        conn.execute("INSERT INTO settings VALUES('access_mode','public')")
        conn.commit()
        conn.close()
        db = Database(tmp.name)  # migration is idempotent
        Database(tmp.name)
        tables = {r["name"] for r in db.query(
            "SELECT name FROM sqlite_master WHERE type='table'")}
        self.assertTrue({"rewrites", "subscriber_policies",
                         "client_names"} <= tables)
        self.assertEqual(db.get_setting("log_retention_days"), "30")
        self.assertEqual(db.get_setting("alert_webhook_url"), "")
        db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        sub_id = db.execute(
            "INSERT INTO subscribers(username,password_hash,created_at)"
            " VALUES(?,?,?)",
            ("u1", auth.hash_password("sub-password"), time.time()))
        db.execute(
            "INSERT INTO subscriber_policies(subscriber_id,"
            "block_categories,safe_search) VALUES(?,?,?)",
            (sub_id, '["adult"]', 1))
        db.execute(
            "INSERT INTO rewrites(domain,answer,qtype,created_at)"
            " VALUES(?,?,?,?)", ("nas.home", "192.168.1.10", "A",
                                 time.time()))
        db.execute(
            "INSERT INTO client_names(ip,name,updated_at) VALUES(?,?,?)",
            ("198.51.100.9", "TV", time.time()))
        backup = db.export_backup()
        for table in ("rewrites", "subscriber_policies", "client_names"):
            self.assertEqual(len(backup[table]), 1, table)
        # Restore into a fresh DB keeps the new tables' rows.
        tmp2 = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp2.close()
        db2 = Database(tmp2.name)
        db2.import_backup(backup)
        self.assertEqual(db2.query_one(
            "SELECT domain FROM rewrites")["domain"], "nas.home")
        self.assertEqual(db2.query_one(
            "SELECT name FROM client_names")["name"], "TV")
        self.assertEqual(db2.query_one(
            "SELECT block_categories FROM subscriber_policies"
        )["block_categories"], '["adult"]')


if __name__ == "__main__":
    unittest.main()
