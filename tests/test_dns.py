import os
import struct
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import auth, dns_wire
from app.db import Database
from app.dns_server import DNSEngine
from app.resolver import DNSCache, Resolver
from app.validation import ValidationError, validate_record


def make_engine():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    db = Database(tmp.name)
    zone_id = db.execute("INSERT INTO zones(name,created_at) VALUES(?,?)",
                         ("example.com", time.time()))
    records = [
        ("@", "A", "192.0.2.10", 3600, None, None, None),
        ("www", "CNAME", "example.com", 3600, None, None, None),
        ("@", "MX", "mail.example.com", 3600, 10, None, None),
        ("mail", "A", "192.0.2.20", 3600, None, None, None),
        ("_minecraft._tcp.play", "SRV", "play.example.com", 300, 0, 25565, 5),
        ("play", "A", "192.0.2.30", 300, None, None, None),
        ("@", "TXT", "v=spf1 mx -all", 3600, None, None, None),
    ]
    for name, rtype, content, ttl, prio, port, weight in records:
        db.execute(
            "INSERT INTO records(zone_id,name,type,content,ttl,priority,port,weight,created_at)"
            " VALUES(?,?,?,?,?,?,?,?,?)",
            (zone_id, name, rtype, content, ttl, prio, port, weight, time.time()))
    return db, DNSEngine(db)


def query(engine, name, qtype, client="127.0.0.1"):
    packet = dns_wire.build_query_packet(name, qtype, txid=0x4242)
    response = engine.handle(packet, client)
    assert response is not None
    return dns_wire.parse_response_meta(response)


class TestWire(unittest.TestCase):
    def test_encode_decode_name(self):
        packet = dns_wire.build_query_packet("www.example.com", "A", txid=7)
        parsed = dns_wire.parse_query(packet)
        self.assertEqual(parsed.txid, 7)
        self.assertEqual(parsed.questions[0].name, "www.example.com")
        self.assertEqual(parsed.questions[0].qtype, "A")

    def test_malformed_packets(self):
        with self.assertRaises(dns_wire.DNSFormatError):
            dns_wire.parse_query(b"\x00\x01")
        with self.assertRaises(dns_wire.DNSFormatError):
            # qdcount=1 but the question name is a bogus compression pointer
            dns_wire.parse_query(struct.pack(">HHHHHH", 1, 0x0100, 1, 0, 0, 0) + b"\xff\xff\xff")


class TestAuthoritative(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db, cls.engine = make_engine()

    def test_a_record(self):
        rcode, count, _ttl, answers = query(self.engine, "example.com", "A")
        self.assertEqual(rcode, 0)
        self.assertEqual(answers[0]["content"], "192.0.2.10")

    def test_cname_chasing(self):
        rcode, count, _ttl, answers = query(self.engine, "www.example.com", "A")
        self.assertEqual(rcode, 0)
        types = [a["type"] for a in answers]
        self.assertIn("CNAME", types)
        self.assertIn("A", types)

    def test_mx(self):
        rcode, count, _ttl, answers = query(self.engine, "example.com", "MX")
        self.assertEqual(answers[0]["content"], "10 mail.example.com")

    def test_srv(self):
        rcode, count, _ttl, answers = query(
            self.engine, "_minecraft._tcp.play.example.com", "SRV")
        self.assertEqual(answers[0]["content"], "0 5 25565 play.example.com")

    def test_soa_and_ns(self):
        _r, _c, _t, answers = query(self.engine, "example.com", "SOA")
        self.assertEqual(answers[0]["type"], "SOA")
        _r, _c, _t, answers = query(self.engine, "example.com", "NS")
        self.assertEqual(answers[0]["content"], "ns1.example.com")

    def test_nxdomain(self):
        rcode, count, _ttl, _a = query(self.engine, "nope.example.com", "A")
        self.assertEqual(rcode, dns_wire.RCODE_NXDOMAIN)

    def test_nodata(self):
        rcode, count, _ttl, _a = query(self.engine, "mail.example.com", "MX")
        self.assertEqual(rcode, 0)
        self.assertEqual(count, 0)

    def test_refused_for_disallowed_client(self):
        # v0.2.0: public by default; restricting allowed_cidrs refuses others.
        self.db.set_setting("allowed_cidrs", "127.0.0.0/8")
        try:
            rcode, _c, _t, _a = query(self.engine, "other.org", "A", client="203.0.113.9")
            self.assertEqual(rcode, dns_wire.RCODE_REFUSED)
        finally:
            self.db.set_setting("allowed_cidrs", "0.0.0.0/0,::/0")

    def test_engine_survives_garbage(self):
        self.assertIsNone(self.engine.handle(b"\x01", "127.0.0.1"))
        response = self.engine.handle(b"\x12\x34garbagegarbage", "127.0.0.1")
        self.assertIsNotNone(response)


class TestValidation(unittest.TestCase):
    def test_bad_ip(self):
        with self.assertRaises(ValidationError):
            validate_record({"name": "@", "type": "A", "content": "999.1.1.1"})

    def test_cname_at_apex(self):
        with self.assertRaises(ValidationError):
            validate_record({"name": "@", "type": "CNAME", "content": "x.example.com"})

    def test_srv_requires_port(self):
        with self.assertRaises(ValidationError):
            validate_record({"name": "_minecraft._tcp", "type": "SRV",
                             "content": "play.example.com"})

    def test_good_record(self):
        rec = validate_record({"name": "www", "type": "A",
                               "content": "192.0.2.1", "ttl": 300})
        self.assertEqual(rec["ttl"], 300)


class TestAuth(unittest.TestCase):
    def test_password_roundtrip(self):
        stored = auth.hash_password("correct horse battery")
        self.assertTrue(auth.verify_password("correct horse battery", stored))
        self.assertFalse(auth.verify_password("wrong", stored))

    def test_totp(self):
        secret = auth.generate_totp_secret()
        counter = int(time.time()) // 30
        code = auth._totp_at(secret, counter)
        self.assertTrue(auth.verify_totp(secret, code))
        self.assertFalse(auth.verify_totp(secret, "000000" if code != "000000" else "111111"))


class TestResolverPolicy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db, cls.engine = make_engine()
        cls.resolver = Resolver(cls.db)

    def test_public_by_default_and_restrictable(self):
        # v0.2.0 default: everyone may use the resolver.
        self.assertTrue(self.resolver.client_allowed("192.168.1.5"))
        self.assertTrue(self.resolver.client_allowed("203.0.113.9"))
        self.assertTrue(self.resolver.public_resolver())
        self.db.set_setting("allowed_cidrs", "192.168.0.0/16,127.0.0.0/8")
        try:
            self.assertTrue(self.resolver.client_allowed("192.168.1.5"))
            self.assertFalse(self.resolver.client_allowed("203.0.113.9"))
        finally:
            self.db.set_setting("allowed_cidrs", "0.0.0.0/0,::/0")

    def test_blocklist(self):
        profile = {"block_ads": 1, "block_malware": 1}
        self.assertTrue(self.resolver.is_blocked("ads.doubleclick.net", profile))
        self.assertFalse(self.resolver.is_blocked("example.org", profile))
        self.db.execute(
            "INSERT INTO blocklist_custom(domain,list_type) VALUES('doubleclick.net','allow')")
        self.resolver.invalidate_custom()  # API does this on every change
        self.assertFalse(self.resolver.is_blocked("ads.doubleclick.net", profile))

    def test_cache(self):
        cache = DNSCache()
        cache.put("example.org", "A", b"packet", 60)
        self.assertEqual(cache.get("example.org", "A"), b"packet")
        self.assertIsNone(cache.get("missing.org", "A"))
        self.assertGreater(cache.hit_rate(), 0)


if __name__ == "__main__":
    unittest.main()
