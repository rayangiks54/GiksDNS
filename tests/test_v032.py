"""v0.3.2 tests: live log enrichment, /queries filters, SSE stream,
and every handled DNS query logged exactly once."""
import http.client
import json
import os
import struct
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import auth, dns_wire
from app.api import App, classify_query, serve
from app.db import Database
from app.dns_server import DNSEngine


class V032Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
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
        for ip in ("203.0.113.7", "127.0.0.1"):
            cls.db.execute(
                "INSERT INTO subscriber_ips(subscriber_id,ip,created_at)"
                " VALUES(?,?,?)", (cls.sub_id, ip, time.time()))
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
        self.db.execute("DELETE FROM query_log")
        self.db.execute("DELETE FROM sni_log")

    # -- helpers -------------------------------------------------------------
    def log(self, client_ip="203.0.113.7", qname="example.com", qtype="A",
            result="NOERROR", blocked=0, cache_hit=0, protocol="udp"):
        return self.db.execute(
            "INSERT INTO query_log(ts,client_ip,qname,qtype,result,"
            "latency_ms,blocked,cache_hit,protocol) VALUES(?,?,?,?,?,?,?,?,?)",
            (time.time(), client_ip, qname, qtype, result, 1.5,
             blocked, cache_hit, protocol))

    def call(self, method, path, body=None, cookie=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        hdrs = {"Content-Type": "application/json"}
        if cookie:
            hdrs["Cookie"] = cookie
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
        cookie = "; ".join(
            part.strip().split(";")[0] for part in cookies.split(",")
            if "giksdns_session=" in part)
        return cookie, data["csrf_token"]


class TestClassification(unittest.TestCase):
    def test_categories(self):
        cases = [
            ({"result": "BLOCKED", "blocked": 1}, "blocked"),
            ({"result": "NXDOMAIN", "blocked": 1}, "blocked"),
            ({"result": "REFUSED"}, "refused"),
            ({"result": "WHITELIST_REFUSED"}, "refused"),
            ({"result": "RATE_LIMITED"}, "refused"),
            ({"result": "SMART"}, "smart"),
            ({"result": "CACHE"}, "cache"),
            ({"result": "STALE"}, "cache"),
            ({"result": "SERVFAIL"}, "error"),
            ({"result": "FORMERR"}, "error"),
            ({"result": "NOERROR"}, "normal"),
            ({"result": "NXDOMAIN"}, "normal"),
            ({"result": "NODATA"}, "normal"),
            ({"result": None}, "normal"),
        ]
        for row, expected in cases:
            self.assertEqual(classify_query(row), expected, row)


class TestQueriesEndpoint(V032Base):
    def test_enrichment_and_default_order(self):
        self.log(qname="first.example")
        self.log(client_ip="198.51.100.9", qname="ads.example",
                 result="BLOCKED", blocked=1)
        cookie, _ = self.login()
        status, data, _ = self.call("GET", "/api/v1/queries?limit=10",
                                    cookie=cookie)
        self.assertEqual(status, 200, data)
        items = data["items"]
        self.assertEqual([i["qname"] for i in items],
                         ["ads.example", "first.example"])  # newest first
        self.assertEqual(items[0]["category"], "blocked")
        self.assertIsNone(items[0]["username"])
        self.assertEqual(items[1]["category"], "normal")
        self.assertEqual(items[1]["username"], "rayan-user")
        self.assertEqual(items[1]["subscriber_name"], "Rayan U")

    def test_after_id_ascending_and_filters(self):
        ids = [self.log(qname="a.example"),
               self.log(qname="b.example", result="WHITELIST_REFUSED"),
               self.log(client_ip="198.51.100.9", qname="c.example",
                        result="SMART"),
               self.log(qname="d.example", result="CACHE", cache_hit=1)]
        cookie, _ = self.login()

        status, data, _ = self.call(
            "GET", f"/api/v1/queries?after_id={ids[0]}&limit=9999",
            cookie=cookie)
        self.assertEqual(status, 200, data)
        self.assertEqual([i["id"] for i in data["items"]], ids[1:])
        self.assertEqual(data["last_id"], ids[-1])
        self.assertEqual([i["category"] for i in data["items"]],
                         ["refused", "smart", "cache"])

        status, data, _ = self.call(
            "GET", "/api/v1/queries?category=refused", cookie=cookie)
        self.assertEqual([i["qname"] for i in data["items"]], ["b.example"])

        status, data, _ = self.call(
            "GET", "/api/v1/queries?category=bogus", cookie=cookie)
        self.assertEqual(status, 422, data)

        # Search matches qname, client IP and subscriber username.
        for q in ("c.example", "198.51.100", "rayan-user", "Rayan"):
            status, data, _ = self.call(
                "GET", f"/api/v1/queries?q={q}", cookie=cookie)
            self.assertEqual(status, 200, data)
            self.assertTrue(data["items"], q)
        status, data, _ = self.call(
            "GET", "/api/v1/queries?q=rayan-user", cookie=cookie)
        self.assertTrue(all(i["username"] == "rayan-user"
                            for i in data["items"]))

        status, data, _ = self.call(
            "GET", "/api/v1/queries?client_ip=198.51.100.9", cookie=cookie)
        self.assertEqual([i["qname"] for i in data["items"]], ["c.example"])

        self.log(qname="ads.example", result="BLOCKED", blocked=1)
        status, data, _ = self.call(
            "GET", "/api/v1/queries?blocked=1", cookie=cookie)
        self.assertEqual([i["qname"] for i in data["items"]], ["ads.example"])

    def test_dashboard_and_portal_recent_enriched(self):
        self.log(qname="dash.example", result="SMART")
        cookie, _ = self.login()
        status, data, _ = self.call("GET", "/api/v1/dashboard", cookie=cookie)
        self.assertEqual(status, 200, data)
        recent = data["recent_queries"][0]
        self.assertEqual(recent["username"], "rayan-user")
        self.assertEqual(recent["category"], "smart")

        self.log(client_ip="127.0.0.1", qname="portal.example",
                 result="BLOCKED", blocked=1)
        status, data, cookies = self.call(
            "POST", "/api/v1/portal/login",
            {"username": "rayan-user", "password": "sub-password"})
        self.assertEqual(status, 200, data)
        portal_cookie = cookies.split(";")[0]
        status, data, _ = self.call("GET", "/api/v1/portal/status",
                                    cookie=portal_cookie)
        self.assertEqual(status, 200, data)
        row = data["recent_queries"][0]
        self.assertEqual(row["qname"], "portal.example")  # old fields kept
        self.assertEqual(row["username"], "rayan-user")
        self.assertEqual(row["category"], "blocked")


class TestEventsStream(V032Base):
    def open_stream(self, path, cookie=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        hdrs = dict(headers or {})
        if cookie:
            hdrs["Cookie"] = cookie
        conn.request("GET", path, headers=hdrs)
        return conn, conn.getresponse()

    @staticmethod
    def read_event(resp):
        event, data, event_id = None, None, None
        while True:
            line = resp.fp.readline()
            if not line:
                raise AssertionError("stream closed early")
            line = line.decode("utf-8").rstrip("\r\n")
            if line == "":
                if event is not None:
                    return event, json.loads(data), event_id
                continue
            if line.startswith(":"):
                continue
            if line.startswith("event:"):
                event = line[6:].strip()
            elif line.startswith("data:"):
                data = line[5:].strip()
            elif line.startswith("id:"):
                event_id = line[3:].strip()

    def test_sse_query_and_sni_events_and_resume(self):
        cookie, _ = self.login()
        before = self.log(qname="before.example")
        conn, resp = self.open_stream(
            f"/api/v1/events?after_id={before}", cookie=cookie)
        try:
            self.assertEqual(resp.status, 200)
            self.assertIn("text/event-stream",
                          resp.getheader("Content-Type"))
            self.assertEqual(resp.getheader("X-Accel-Buffering"), "no")
            event, data, _ = self.read_event(resp)
            self.assertEqual(event, "hello")
            self.assertEqual(data["last_query_id"], before)

            qid = self.log(qname="live.example", result="BLOCKED", blocked=1)
            sid = self.db.execute(
                "INSERT INTO sni_log(ts,client_ip,domain,bytes_up,"
                "bytes_down,duration_ms,result) VALUES(?,?,?,?,?,?,?)",
                (time.time(), "203.0.113.7", "store.steampowered.com",
                 100, 2000, 50, "relayed"))
            seen = {}
            for _ in range(2):
                event, data, event_id = self.read_event(resp)
                seen[event] = (data, event_id)
            self.assertEqual(seen["query"][0]["id"], qid)
            self.assertEqual(seen["query"][0]["username"], "rayan-user")
            self.assertEqual(seen["query"][0]["category"], "blocked")
            self.assertEqual(seen["query"][1], f"q-{qid}")
            self.assertEqual(seen["sni"][0]["id"], sid)
            self.assertEqual(seen["sni"][0]["username"], "rayan-user")
            self.assertEqual(seen["sni"][0]["domain"],
                             "store.steampowered.com")
            self.assertEqual(seen["sni"][1], f"s-{sid}")
        finally:
            conn.close()

        # Resume from Last-Event-ID: only newer rows, no duplicates.
        newer = self.log(qname="newer.example")
        conn, resp = self.open_stream(
            "/api/v1/events", cookie=cookie,
            headers={"Last-Event-ID": f"q-{qid}"})
        try:
            event, data, _ = self.read_event(resp)
            self.assertEqual(event, "hello")
            event, data, event_id = self.read_event(resp)
            self.assertEqual(event, "query")
            self.assertEqual(data["id"], newer)
            self.assertEqual(event_id, f"q-{newer}")
        finally:
            conn.close()

    def test_sse_requires_auth_and_caps_streams(self):
        status, data, _ = self.call("GET", "/api/v1/events")
        self.assertEqual(status, 401, data)

        cookie, _ = self.login()
        original = self.app.sse_semaphore
        self.app.sse_semaphore = threading.BoundedSemaphore(0)
        try:
            status, data, _ = self.call("GET", "/api/v1/events",
                                        cookie=cookie)
            self.assertEqual(status, 503, data)
        finally:
            self.app.sse_semaphore = original


class TestEveryQueryLogged(V032Base):
    def rows(self):
        return self.db.query(
            "SELECT qname,result,blocked FROM query_log ORDER BY id")

    def test_any_and_rate_limited_and_formerr_logged(self):
        engine = self.app.engine
        packet = dns_wire.build_query_packet("example.org", "ANY", txid=1)
        self.assertIsNotNone(engine.handle(packet, "203.0.113.7"))

        # Exhaust the rate limiter, then one more must log RATE_LIMITED.
        engine.resolver.check_rate = lambda ip: False
        try:
            packet = dns_wire.build_query_packet("example.org", "A", txid=2)
            self.assertIsNotNone(engine.handle(packet, "203.0.113.7"))
        finally:
            del engine.resolver.check_rate

        # No-question packet -> FORMERR, still logged once.
        packet = struct.pack(">HHHHHH", 3, 0x0100, 0, 0, 0, 0)
        self.assertIsNotNone(engine.handle(packet, "203.0.113.7"))
        # Unparseable question -> FORMERR, still logged once.
        packet = (struct.pack(">HHHHHH", 4, 0x0100, 1, 0, 0, 0)
                  + b"\xff\xff\xff")
        self.assertIsNotNone(engine.handle(packet, "203.0.113.7"))

        self.assertEqual(
            [(r["qname"], r["result"]) for r in self.rows()],
            [("example.org", "REFUSED"),
             ("example.org", "RATE_LIMITED"),
             ("", "FORMERR"),
             ("", "FORMERR")])

    def test_whitelist_refused_and_blocked_logged(self):
        engine = self.app.engine
        self.db.set_setting("access_mode", "whitelist")
        try:
            packet = dns_wire.build_query_packet("example.org", "A", txid=5)
            engine.handle(packet, "198.51.100.99")  # not registered
        finally:
            self.db.set_setting("access_mode", "public")

        self.db.execute(
            "INSERT OR IGNORE INTO blocklist_custom(domain,list_type)"
            " VALUES('ads.example','deny')")
        engine.resolver.invalidate_blocklist_cache() \
            if hasattr(engine.resolver, "invalidate_blocklist_cache") else None
        packet = dns_wire.build_query_packet("ads.example", "A", txid=6)
        engine.handle(packet, "203.0.113.7")

        rows = self.rows()
        self.assertEqual(rows[0]["result"], "WHITELIST_REFUSED")
        self.assertEqual(rows[1]["result"], "BLOCKED")
        self.assertEqual(rows[1]["blocked"], 1)


if __name__ == "__main__":
    unittest.main()
