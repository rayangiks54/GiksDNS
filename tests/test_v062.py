"""v0.6.2 backend audit regression tests.

Covers the bug classes found in the full audit: malformed DNS wire
input, EDNS/qtype handling, authoritative edge cases, cache TTLs,
upstream validation/failover, DB lock poisoning, backup validation,
auth/session invalidation, viewer exposure, XFF spoofing, strict API
validation, portal session rechecks, SNI/Host parsing and relay quota.
"""
import http.client
import json
import os
import random
import socket
import struct
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import auth, dns_wire, health
from app.api import App, serve
from app.db import Database
from app.dns_server import DNSEngine
from app.resolver import DNSCache, RateLimiter, Resolver, parse_blocklist_text
from app.sni_proxy import parse_http_host, relay
from app.validation import ValidationError, validate_record


def make_db():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    return Database(tmp.name)


def add_zone(db, name="example.com"):
    return db.execute("INSERT INTO zones(name,created_at) VALUES(?,?)",
                      (name, time.time()))


def add_record(db, zone_id, name, rtype, content, ttl=3600, priority=None,
               port=None, weight=None):
    return db.execute(
        "INSERT INTO records(zone_id,name,type,content,ttl,priority,port,"
        "weight,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
        (zone_id, name, rtype, content, ttl, priority, port, weight,
         time.time()))


def a_response(query_packet, ip="192.0.2.1", ttl=300):
    q = dns_wire.parse_query(query_packet)
    return dns_wire.build_response(q, 0, [(q.questions[0].name, {
        "name": q.questions[0].name, "type": "A", "content": ip,
        "ttl": ttl})])


class TestDnsWireAudit(unittest.TestCase):
    def setUp(self):
        self.db = make_db()
        self.zone = add_zone(self.db)
        self.engine = DNSEngine(self.db)

    def handle(self, packet, client="127.0.0.1"):
        return self.engine.handle(packet, client)

    def test_malformed_fuzz_never_crashes(self):
        rng = random.Random(20261227)
        base = dns_wire.build_query_packet("www.example.com", "A")
        packets = [b"", b"\x00", b"\xff" * 11, base[:5], base[:-3]]
        for _ in range(300):
            data = bytearray(rng.randbytes(rng.randrange(0, 80)))
            packets.append(bytes(data))
        for _ in range(200):
            data = bytearray(base)
            for _ in range(rng.randrange(1, 6)):
                data[rng.randrange(len(data))] = rng.randrange(256)
            packets.append(bytes(data))
        for packet in packets:
            response = self.handle(packet)
            self.assertTrue(response is None or isinstance(response, bytes))

    def test_compression_loop_and_bad_labels_rejected(self):
        loop = struct.pack(">HHHHHH", 1, 0x0100, 1, 0, 0, 0) \
            + b"\xc0\x0c" + struct.pack(">HH", 1, 1)
        with self.assertRaises(dns_wire.DNSFormatError):
            dns_wire.parse_query(loop)
        response = self.handle(loop)
        self.assertIsNotNone(response)
        self.assertEqual(dns_wire.extended_rcode(response), 1)  # FORMERR

    def test_unknown_qtype_echoed_not_a(self):
        packet = dns_wire.build_query_packet("example.com", 65, txid=9)
        response = self.handle(packet)
        _name, offset = dns_wire.decode_name(response, 12)
        self.assertEqual(struct.unpack(">H", response[offset:offset + 2])[0], 65)

    def test_edns_badvers_and_opt_reply(self):
        packet = bytearray(dns_wire.build_query_packet(
            "example.com", "A", edns=True))
        # OPT TTL: extended rcode | version | flags. Bump version to 1.
        packet[-5] = 1  # EDNS version byte in OPT TTL
        response = self.handle(bytes(packet))
        self.assertEqual(dns_wire.extended_rcode(response), 16)  # BADVERS
        self.assertEqual(struct.unpack(">H", response[10:12])[0], 1)

    def test_opcode_qclass_and_multi_question(self):
        packet = bytearray(dns_wire.build_query_packet("example.com", "A"))
        packet[2] |= 0x08  # opcode 1 (IQUERY/UPDATE family)
        self.assertEqual(
            dns_wire.extended_rcode(self.handle(bytes(packet))), 4)  # NOTIMP
        packet = bytearray(dns_wire.build_query_packet("example.com", "A"))
        packet[-1] = 3  # qclass CH
        self.assertEqual(
            dns_wire.extended_rcode(self.handle(bytes(packet))), 5)  # REFUSED
        packet = bytearray(dns_wire.build_query_packet("example.com", "A"))
        packet[4:6] = struct.pack(">H", 2)
        self.assertEqual(
            dns_wire.extended_rcode(self.handle(bytes(packet))), 1)  # FORMERR

    def test_wildcard_empty_nonterminal_apex_cname_loop(self):
        add_record(self.db, self.zone, "*", "A", "192.0.2.99")
        add_record(self.db, self.zone, "a.b", "A", "192.0.2.5")
        add_record(self.db, self.zone, "loop1", "CNAME", "loop2.example.com")
        add_record(self.db, self.zone, "loop2", "CNAME", "loop1.example.com")
        # Deep name matches *.example.com via closest encloser.
        rcode, _n, _t, answers = dns_wire.parse_response_meta(self.handle(
            dns_wire.build_query_packet("x.y.example.com", "A")))
        self.assertEqual((rcode, answers[0]["content"]), (0, "192.0.2.99"))
        # b.example.com is an empty non-terminal: NODATA, no wildcard.
        rcode, count, _t, _a = dns_wire.parse_response_meta(self.handle(
            dns_wire.build_query_packet("b.example.com", "A")))
        self.assertEqual((rcode, count), (0, 0))
        # Apex with no A record: NODATA not NXDOMAIN.
        rcode, count, _t, _a = dns_wire.parse_response_meta(self.handle(
            dns_wire.build_query_packet("example.com", "AAAA")))
        self.assertEqual((rcode, count), (0, 0))
        # CNAME loop terminates without duplicate cycle answers.
        _r, count, _t, answers = dns_wire.parse_response_meta(self.handle(
            dns_wire.build_query_packet("loop1.example.com", "A")))
        self.assertLessEqual(count, 2)
        self.assertEqual(len({a["name"] for a in answers}), len(answers))

    def test_ttl_zero_and_mx_priority_zero_preserved(self):
        q = dns_wire.parse_query(
            dns_wire.build_query_packet("example.com", "MX"))
        packet = dns_wire.build_response(q, 0, [("example.com", {
            "name": "example.com", "type": "MX",
            "content": "mail.example.com", "ttl": 0, "priority": 0})])
        _r, _n, ttl, answers = dns_wire.parse_response_meta(packet)
        self.assertEqual(ttl, 0)
        self.assertTrue(answers[0]["content"].startswith("0 "))

    def test_validation_rejects_unencodable_records(self):
        bad = [
            {"name": "a" * 64, "type": "A", "content": "192.0.2.1"},
            {"name": "www.*", "type": "A", "content": "192.0.2.1"},
            {"name": "@", "type": "CAA", "content": '999 issue "x.example"'},
            {"name": "@", "type": "CAA", "content": '0 issue ""'},
            {"name": "@", "type": "AAAA", "content": "fe80::1%eth0"},
            {"name": "@", "type": "TXT", "content": "bad\nline"},
            {"name": "@", "type": "A", "content": "192.0.2.1", "ttl": True},
            {"name": "@", "type": "A", "content": "192.0.2.1", "ttl": 1.9},
            {"name": ["x"], "type": "A", "content": "192.0.2.1"},
            {"name": "@", "type": "A", "content": 123},
        ]
        for record in bad:
            with self.assertRaises(ValidationError, msg=str(record)):
                validate_record(record)


class TestResolverAudit(unittest.TestCase):
    def setUp(self):
        self.db = make_db()
        self.resolver = Resolver(self.db)

    def test_cache_ttl_decrements_and_stale_is_zero(self):
        packet = dns_wire.build_query_packet("example.com", "A")
        response = a_response(packet, ttl=300)
        cache = DNSCache()
        cache.put("example.com", "A", response, 300)
        with cache._lock:
            expiry, stored_packet, stored_at = \
                cache._data[("example.com", "A", "")]
            cache._data[("example.com", "A", "")] = (
                expiry, stored_packet, stored_at - 120)
        _r, _n, ttl, _a = dns_wire.parse_response_meta(
            cache.get("example.com", "A"))
        self.assertLessEqual(ttl, 181)
        self.assertGreaterEqual(ttl, 179)
        with cache._lock:
            expiry, stored_packet, stored_at = \
                cache._data[("example.com", "A", "")]
            cache._data[("example.com", "A", "")] = (
                time.time() - 10, stored_packet, stored_at)
        _r, _n, ttl, _a = dns_wire.parse_response_meta(
            cache.get_stale("example.com", "A"))
        self.assertEqual(ttl, 0)

    def test_cache_key_separation(self):
        cache = DNSCache()
        packet = dns_wire.build_query_packet("example.com", "A")
        cache.put("example.com", "A", a_response(packet, "192.0.2.1"),
                  300, extra="profile-a")
        self.assertIsNone(cache.get("example.com", "A", extra="profile-b"))
        self.assertIsNotNone(cache.get("example.com", "A", extra="profile-a"))

    def test_upstream_validation_rejects_wrong_question(self):
        good_q = dns_wire.build_query_packet("example.com", "A")
        wrong = a_response(dns_wire.build_query_packet("evil.example", "A"))
        self.assertFalse(dns_wire.validate_upstream_response(
            wrong, "example.com", 1))
        self.assertTrue(dns_wire.validate_upstream_response(
            a_response(good_q), "example.com", 1))
        # A query (QR=0) is not a response.
        self.assertFalse(dns_wire.validate_upstream_response(
            good_q, "example.com", 1))

    def test_forward_failover_past_servfail_and_txid_rewrite(self):
        packet = dns_wire.build_query_packet("example.com", "A", txid=0x1111)
        query = dns_wire.parse_query(packet)
        calls = []

        def fake_query(up_packet, upstream, timeout, expect=None):
            calls.append(upstream)
            up_query = dns_wire.parse_query(up_packet)
            self.assertNotEqual(up_query.txid, 0x1111)  # fresh txid
            if upstream == "192.0.2.53":
                return dns_wire.build_response(up_query, 2, []), 1.0
            return a_response(up_packet, "192.0.2.77"), 1.0

        with mock.patch.object(self.resolver, "_query_upstream",
                               side_effect=fake_query):
            response = self.resolver.forward(
                packet, ["192.0.2.53", "198.51.100.53"], query=query)
        self.assertEqual(len(calls), 2)
        self.assertEqual(struct.unpack(">H", response[:2])[0], 0x1111)
        _r, _n, _t, answers = dns_wire.parse_response_meta(response)
        self.assertEqual(answers[0]["content"], "192.0.2.77")

    def test_blocklist_partial_failure_keeps_old_list(self):
        self.db.set_setting("blocklist_urls",
                            "https://a.example/list,https://b.example/list")
        self.db.execute(
            "INSERT INTO blocklist_remote(domain,source,updated_at)"
            " VALUES('ads.example','old',?)", (time.time(),))
        self.resolver._remote_cache = None

        def fetch(url):
            if "a.example" in url:
                return "0.0.0.0 new.example\n"
            raise OSError("boom")

        result = self.resolver.refresh_blocklist(fetch=fetch)
        self.assertFalse(result["updated"])
        domains = {r["domain"] for r in self.db.query(
            "SELECT domain FROM blocklist_remote")}
        self.assertEqual(domains, {"ads.example"})

    def test_blocklist_parser_adblock_options_and_single_label(self):
        domains = parse_blocklist_text(
            "||ads.example.com^$third-party\n"
            "0.0.0.0 tracker.example.net # comment\n"
            "example.org\n")
        self.assertIn("ads.example.com", domains)
        self.assertIn("tracker.example.net", domains)

    def test_rate_limiter_bucket_cap(self):
        limiter = RateLimiter(max_buckets=50)
        for i in range(200):
            limiter.allow(f"192.0.2.{i}", 50, 100)
        self.assertLessEqual(len(limiter._buckets), 60)


class TestDbAudit(unittest.TestCase):
    def test_failed_write_does_not_poison_lock(self):
        db = make_db()
        db.execute("INSERT INTO zones(name,created_at) VALUES('a.example',?)",
                   (time.time(),))
        with self.assertRaises(Exception):
            db.execute(
                "INSERT INTO zones(name,created_at) VALUES('a.example',?)",
                (time.time(),))
        # Next write on the same connection must succeed immediately.
        db.execute("INSERT INTO zones(name,created_at) VALUES('b.example',?)",
                   (time.time(),))

    def test_backup_partial_and_no_admin_rejected(self):
        db = make_db()
        with self.assertRaises(ValueError):
            db.import_backup({"format": "giksdns-backup", "version": 1,
                              "users": [], "settings": [], "zones": [],
                              "records": []})
        with self.assertRaises(ValueError):
            db.import_backup({"format": "giksdns-backup", "version": 99})
        backup = db.export_backup()
        backup["users"] = [{
            "id": 1, "username": "viewer",
            "password_hash": auth.hash_password("viewer-password"),
            "role": "viewer", "created_at": time.time()}]
        with self.assertRaises(ValueError):
            db.import_backup(backup)

    def test_backup_session_identity_not_transferred(self):
        db = make_db()
        admin_id = db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        db.execute(
            "INSERT INTO sessions(token_hash,user_id,expires_at,created_at)"
            " VALUES(?,?,?,?)",
            (auth.hash_token("live-token"), admin_id,
             time.time() + 3600, time.time()))
        backup = db.export_backup()
        # Same numeric id, different person/hash: session must die.
        backup["users"][0]["username"] = "attacker"
        backup["users"][0]["password_hash"] = auth.hash_password(
            "attacker-password")
        db.import_backup(backup)
        self.assertIsNone(db.query_one(
            "SELECT * FROM sessions WHERE token_hash=?",
            (auth.hash_token("live-token"),)))

    def test_health_poison_server_does_not_skip_others(self):
        db = make_db()
        for name in ("bad", "good"):
            db.execute(
                "INSERT INTO game_servers(name,game_type,ip,port,created_at)"
                " VALUES(?,?,?,?,?)",
                (name, "generic", "127.0.0.1", 1, time.time()))
        monitor = health.HealthMonitor(db, interval=0.01)
        original = health.check_server
        seen = []

        def flaky(db_, server):
            seen.append(server["name"])
            if server["name"] == "bad":
                raise RuntimeError("poison")
            monitor.stop()
            return server

        with mock.patch.object(health, "check_server", flaky):
            monitor.run()
        self.assertEqual(seen, ["bad", "good"])
        self.assertIs(original, health.check_server)


class ApiBase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = make_db()
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("admin", auth.hash_password("admin-password"), "admin",
             time.time()))
        cls.db.execute(
            "INSERT INTO users(username,password_hash,role,created_at)"
            " VALUES(?,?,?,?)",
            ("viewer", auth.hash_password("viewer-password"), "viewer",
             time.time()))
        static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
        cls.app = App(cls.db, DNSEngine(cls.db), "test-secret", static_dir)
        cls.server = serve(cls.app, "127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever,
                         daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def call(self, method, path, body=None, cookie=None, csrf=None,
             headers=None, raw=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        hdrs = {"Content-Type": "application/json"}
        if cookie:
            hdrs["Cookie"] = cookie
        if csrf:
            hdrs["X-CSRF-Token"] = csrf
        hdrs.update(headers or {})
        payload = raw if raw is not None else (
            json.dumps(body) if body is not None else None)
        conn.request(method, path, payload, hdrs)
        resp = conn.getresponse()
        data_raw = resp.read()
        set_cookie = resp.getheader("Set-Cookie")
        conn.close()
        try:
            data = json.loads(data_raw)
        except (json.JSONDecodeError, UnicodeDecodeError):
            data = data_raw.decode("utf-8", "replace")
        return resp.status, data, set_cookie

    def login(self, username="admin", password="admin-password"):
        status, data, set_cookie = self.call(
            "POST", "/api/v1/auth/login",
            {"username": username, "password": password})
        self.assertEqual(status, 200, data)
        cookie = next(p.strip().split(";")[0]
                      for p in set_cookie.split(",")
                      if "giksdns_session=" in p)
        return cookie, data["csrf_token"]


class TestApiAudit(ApiBase):
    def test_viewer_cannot_probe_or_see_webhook(self):
        self.db.set_setting("alert_webhook_url",
                            "https://hooks.example/secret-token")
        cookie, csrf = self.login("viewer", "viewer-password")
        status, data, _ = self.call("GET", "/api/v1/settings", cookie=cookie)
        self.assertEqual(status, 200)
        self.assertEqual(data["alert_webhook_url"], "***")
        for path, body in (("/api/v1/upstreams/test",
                            {"upstreams": ["1.1.1.1"]}),
                           ("/api/v1/tools/lookup",
                            {"name": "example.com", "type": "A"})):
            status, _d, _ = self.call("POST", path, body, cookie, csrf)
            self.assertEqual(status, 403, path)
        status, _d, _ = self.call("GET", "/metrics", cookie=cookie)
        self.assertEqual(status, 403)

    def test_settings_atomic_and_strict_bool(self):
        cookie, csrf = self.login()
        self.db.set_setting("smartdns_enabled", "1")
        status, _d, _ = self.call(
            "PUT", "/api/v1/settings",
            {"smartdns_enabled": False, "access_mode": "bogus"},
            cookie, csrf)
        self.assertEqual(status, 422)
        self.assertEqual(self.db.get_setting("smartdns_enabled"), "1")
        status, data, _ = self.call(
            "PUT", "/api/v1/settings",
            {"smartdns_enabled": "false"}, cookie, csrf)
        self.assertEqual(status, 200, data)
        self.assertFalse(data["smartdns_enabled"])
        self.call("PUT", "/api/v1/settings",
                  {"smartdns_enabled": True}, cookie, csrf)
        for bad in ({"rate_limit_qps": True},
                    {"rate_limit_qps": float("inf")},
                    {"blocklist_urls": [123]},
                    {"alert_webhook_url": {"x": 1}}):
            status, _d, _ = self.call(
                "PUT", "/api/v1/settings", bad, cookie, csrf)
            self.assertEqual(status, 422, bad)

    def test_password_change_invalidates_sessions_and_keys(self):
        cookie, csrf = self.login()
        status, key, _ = self.call("POST", "/api/v1/api-keys",
                                   {"name": "k"}, cookie, csrf)
        self.assertEqual(status, 201, key)
        admin_id = self.db.query_one(
            "SELECT id FROM users WHERE username='admin'")["id"]
        other_cookie, _ = self.login()
        status, _d, _ = self.call(
            "PUT", f"/api/v1/users/{admin_id}",
            {"password": "new-admin-password"}, cookie, csrf)
        self.assertEqual(status, 200)
        # Other session + API key dead; current session alive.
        status, _d, _ = self.call("GET", "/api/v1/zones",
                                  cookie=other_cookie)
        self.assertEqual(status, 401)
        status, _d, _ = self.call(
            "GET", "/api/v1/zones", headers={"X-API-Key": key["key"]})
        self.assertEqual(status, 401)
        status, _d, _ = self.call("GET", "/api/v1/zones", cookie=cookie)
        self.assertEqual(status, 200)
        # Restore for other tests.
        self.db.execute(
            "UPDATE users SET password_hash=? WHERE username='admin'",
            (auth.hash_password("admin-password"),))

    def test_api_validation_fuzz_no_500(self):
        cookie, csrf = self.login()
        cases = [
            ("POST", "/api/v1/subscribers",
             {"username": "sub1", "password": "sub-password",
              "name": ["x"], "max_ips": 0}),
            ("POST", "/api/v1/subscribers",
             {"username": "sub1", "password": "sub-password",
              "expires_at": "nan"}),
            ("POST", "/api/v1/subscribers",
             {"username": "sub1", "password": "sub-password",
              "enabled": "maybe"}),
            ("POST", "/api/v1/game-servers",
             {"name": "g", "ip": "192.0.2.1", "port": True}),
            ("POST", "/api/v1/game-servers",
             {"name": "g", "ip": "192.0.2.1", "zone_id": 99999}),
            ("POST", "/api/v1/profiles",
             {"name": "p", "upstreams": ["999.1.1.1"]}),
            ("POST", "/api/v1/resolver-clients",
             {"cidr": "192.0.2.0/24", "profile_id": 99999}),
            ("POST", "/api/v1/resolver-clients",
             {"cidr": "192.0.2.0/24", "rate_limit_qps": -5}),
            ("GET", "/api/v1/records/1.9", None),
            ("POST", "/api/v1/tools/lookup",
             {"name": ["x"], "type": "A"}),
        ]
        for method, path, body in cases:
            status, data, _ = self.call(method, path, body, cookie, csrf)
            self.assertIn(status, (404, 409, 422), (path, status, data))

    def test_subscriber_enabled_zero_and_portal_session_recheck(self):
        cookie, csrf = self.login()
        status, sub, _ = self.call(
            "POST", "/api/v1/subscribers",
            {"username": "portaluser", "password": "sub-password",
             "enabled": 0}, cookie, csrf)
        self.assertEqual(status, 201, sub)
        self.assertFalse(sub["enabled"])
        self.call("PUT", f"/api/v1/subscribers/{sub['id']}",
                  {"enabled": True}, cookie, csrf)
        status, _d, set_cookie = self.call(
            "POST", "/api/v1/portal/login",
            {"username": "portaluser", "password": "sub-password"})
        self.assertEqual(status, 200)
        portal_cookie = set_cookie.split(";")[0]
        status, _d, _ = self.call("GET", "/api/v1/portal/me",
                                  cookie=portal_cookie)
        self.assertEqual(status, 200)
        # Disabling kills the live portal session.
        self.call("PUT", f"/api/v1/subscribers/{sub['id']}",
                  {"enabled": False}, cookie, csrf)
        status, _d, _ = self.call("GET", "/api/v1/portal/me",
                                  cookie=portal_cookie)
        self.assertEqual(status, 401)

    def test_totp_replay_and_failure_counted(self):
        cookie, csrf = self.login()
        secret = auth.generate_totp_secret()
        self.db.execute(
            "UPDATE users SET totp_secret=?, totp_enabled=1,"
            " totp_last_counter=-1 WHERE username='viewer'", (secret,))
        code = auth._totp_at(secret, int(time.time()) // 30)
        body = {"username": "viewer", "password": "viewer-password",
                "totp": code}
        try:
            status, _d, _ = self.call("POST", "/api/v1/auth/login", body)
            self.assertEqual(status, 200)
            # Same code again: replay refused.
            status, _d, _ = self.call("POST", "/api/v1/auth/login", body)
            self.assertEqual(status, 401)
        finally:
            self.db.execute(
                "UPDATE users SET totp_enabled=0, totp_secret=NULL,"
                " totp_last_counter=-1 WHERE username='viewer'")

    def test_doh_bad_name_and_content_type(self):
        status, _d, _ = self.call(
            "GET", "/dns-query?name=" + "a" * 64 + ".example.com&type=A",
            headers={"Accept": "application/dns-json"})
        self.assertEqual(status, 400)
        status, _d, _ = self.call(
            "POST", "/dns-query", raw=b"\x00" * 12,
            headers={"Content-Type": "text/plain"})
        self.assertEqual(status, 415)


class TestSniAudit(unittest.TestCase):
    def test_http_host_strict(self):
        self.assertEqual(
            parse_http_host(b"GET / HTTP/1.1\r\nHost: example.com\r\n\r\n"),
            ("ok", "example.com"))
        for bad in (b"GET / HTTP/1.1\r\nHost: a.com\r\nHost: b.com\r\n\r\n",
                    b"GET / HTTP/1.1\r\nHost: a.com:443:evil\r\n\r\n",
                    b"GET http://evil.com/ HTTP/1.1\r\nHost: a.com\r\n\r\n"):
            status, host = parse_http_host(bad)
            self.assertEqual(status, "invalid", bad)
            self.assertIsNone(host)

    def test_relay_initial_chunk_quota_truncated(self):
        client_a, client_b = socket.socketpair()
        origin_a, origin_b = socket.socketpair()
        try:
            result = {}

            def run():
                result["bytes"] = relay(
                    client_a, origin_a, initial=b"x" * 1000,
                    idle_timeout=2, quota_remaining=lambda up, down: 100)

            thread = threading.Thread(target=run, daemon=True)
            thread.start()
            origin_b.settimeout(3)
            received = b""
            try:
                while len(received) < 100:
                    chunk = origin_b.recv(4096)
                    if not chunk:
                        break
                    received += chunk
            except socket.timeout:
                pass
            thread.join(timeout=3)
            self.assertLessEqual(len(received), 100)
        finally:
            for sock in (client_a, client_b, origin_a, origin_b):
                sock.close()


if __name__ == "__main__":
    unittest.main()
