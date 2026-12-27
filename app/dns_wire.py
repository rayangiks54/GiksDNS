"""DNS wire-format parsing and building (RFC 1035), stdlib only.

The parser is deliberately defensive: malformed packets raise DNSFormatError
and must never crash the server.
"""
import ipaddress
import struct

TYPE_CODES = {
    "A": 1, "NS": 2, "CNAME": 5, "SOA": 6, "PTR": 12, "MX": 15,
    "TXT": 16, "AAAA": 28, "SRV": 33, "CAA": 257, "ANY": 255,
}
CODE_TYPES = {v: k for k, v in TYPE_CODES.items()}
CLASS_IN = 1

RCODE_NOERROR = 0
RCODE_FORMERR = 1
RCODE_SERVFAIL = 2
RCODE_NXDOMAIN = 3
RCODE_REFUSED = 5
RCODE_NAMES = {0: "NOERROR", 1: "FORMERR", 2: "SERVFAIL", 3: "NXDOMAIN",
               4: "NOTIMP", 5: "REFUSED", 16: "BADVERS"}


class DNSFormatError(Exception):
    pass


def normalize_name(name):
    name = (name or "").strip().rstrip(".").lower()
    return name


def encode_name(name):
    name = normalize_name(name)
    if not name:
        return b"\x00"
    out = b""
    for label in name.split("."):
        try:
            raw = label.encode("idna") if any(ord(c) > 127 for c in label) \
                else label.encode("ascii")
        except (UnicodeError, ValueError) as err:
            raise DNSFormatError(f"bad label {label!r}") from err
        if not raw or len(raw) > 63:
            raise DNSFormatError(f"bad label {label!r}")
        out += bytes([len(raw)]) + raw
    if len(out) > 254:
        raise DNSFormatError("name too long")
    return out + b"\x00"


def decode_name(packet, offset):
    """Return (name, next_offset). Handles compression pointers safely."""
    labels = []
    jumped = False
    next_offset = None
    seen = set()
    while True:
        if offset >= len(packet):
            raise DNSFormatError("name out of bounds")
        length = packet[offset]
        if length == 0:
            offset += 1
            break
        if length & 0xC0 == 0xC0:
            if offset + 1 >= len(packet):
                raise DNSFormatError("truncated pointer")
            pointer = ((length & 0x3F) << 8) | packet[offset + 1]
            if pointer in seen or pointer >= len(packet):
                raise DNSFormatError("bad compression pointer")
            seen.add(pointer)
            if not jumped:
                next_offset = offset + 2
            jumped = True
            offset = pointer
            continue
        if length & 0xC0:
            raise DNSFormatError("bad label type")
        offset += 1
        if offset + length > len(packet):
            raise DNSFormatError("label out of bounds")
        labels.append(packet[offset:offset + length].decode("utf-8", "replace"))
        offset += length
        if len(labels) > 127 or sum(len(x) + 1 for x in labels) > 255:
            raise DNSFormatError("name too long")
    return ".".join(labels).lower(), (next_offset if jumped else offset)


class Question:
    def __init__(self, name, qtype, qclass=CLASS_IN, qtype_code=None):
        self.name = normalize_name(name)
        self.qtype = qtype  # string like "A"
        self.qclass = qclass
        if qtype_code is None:
            qtype_code = TYPE_CODES.get(str(qtype).upper(), 1)
        self.qtype_code = int(qtype_code)


class Query:
    def __init__(self, txid, flags, questions, raw, edns_bufsize=None,
                 edns_version=0, edns_do=False):
        self.txid = txid
        self.flags = flags
        self.questions = questions
        self.raw = raw
        self.rd = bool(flags & 0x0100)
        self.cd = bool(flags & 0x0010)  # checking-disabled, copied to replies
        self.edns_bufsize = edns_bufsize  # advertised UDP size, if EDNS OPT sent
        self.edns_version = edns_version
        self.edns_do = edns_do
        self.opcode = (flags >> 11) & 0x0F


def parse_query(packet):
    if len(packet) < 12:
        raise DNSFormatError("packet too short")
    txid, flags, qd, an, ns, ar = struct.unpack(">HHHHHH", packet[:12])
    if flags & 0x8000:
        raise DNSFormatError("not a query")
    offset = 12
    questions = []
    for _ in range(qd):
        name, offset = decode_name(packet, offset)
        if offset + 4 > len(packet):
            raise DNSFormatError("truncated question")
        qtype_code, qclass = struct.unpack(">HH", packet[offset:offset + 4])
        offset += 4
        questions.append(Question(name, CODE_TYPES.get(qtype_code, str(qtype_code)), qclass, qtype_code))
    # Best-effort EDNS OPT scan (additional section): the OPT record's CLASS
    # field is the requester's advertised UDP payload size. Malformed
    # trailing records must not reject an otherwise valid question.
    edns_bufsize = None
    edns_version = 0
    edns_do = False
    try:
        for _ in range(an + ns + ar):
            _name, offset = decode_name(packet, offset)
            if offset + 10 > len(packet):
                break
            rtype, rclass, _ttl, rdlen = struct.unpack(
                ">HHIH", packet[offset:offset + 10])
            offset += 10 + rdlen
            if offset > len(packet):
                break
            if rtype == 41:  # OPT: root name only, exactly one
                if _name or edns_bufsize is not None:
                    raise DNSFormatError("bad EDNS OPT")
                edns_bufsize = max(512, rclass)
                edns_version = (_ttl >> 16) & 0xFF
                edns_do = bool(_ttl & 0x8000)
    except DNSFormatError:
        # A malformed OPT must not kill an otherwise valid question,
        # unless it is a duplicate/non-root OPT we explicitly rejected:
        # safest is to ignore EDNS entirely then.
        edns_bufsize, edns_version, edns_do = None, 0, False
    return Query(txid, flags, questions, packet, edns_bufsize,
                 edns_version, edns_do)


def parse_response_meta(packet):
    """Return (rcode, answer_count, min_answer_ttl or None, answers list of dicts)."""
    if len(packet) < 12:
        raise DNSFormatError("packet too short")
    _txid, flags, qd, an, ns, _ar = struct.unpack(">HHHHHH", packet[:12])
    rcode = flags & 0x000F
    offset = 12
    for _ in range(qd):
        _name, offset = decode_name(packet, offset)
        if offset + 4 > len(packet):
            raise DNSFormatError("truncated question")
        offset += 4
    answers = []
    min_ttl = None
    for section, count in (("answer", an), ("authority", ns)):
        for _ in range(count):
            name, offset = decode_name(packet, offset)
            if offset + 10 > len(packet):
                raise DNSFormatError("truncated RR")
            rtype, _rclass, ttl, rdlen = struct.unpack(">HHIH", packet[offset:offset + 10])
            offset += 10
            rdata = packet[offset:offset + rdlen]
            if len(rdata) < rdlen:
                raise DNSFormatError("truncated RDATA")
            content = _rdata_to_text(packet, offset, rtype, rdata)
            if section == "answer":
                answers.append({
                    "name": name, "type": CODE_TYPES.get(rtype, str(rtype)),
                    "ttl": ttl, "content": content,
                })
                min_ttl = ttl if min_ttl is None else min(min_ttl, ttl)
            offset += rdlen
    return rcode, an, min_ttl, answers


def _rdata_to_text(packet, offset, rtype, rdata):
    try:
        if rtype == 1 and len(rdata) == 4:
            return str(ipaddress.IPv4Address(rdata))
        if rtype == 28 and len(rdata) == 16:
            return str(ipaddress.IPv6Address(rdata))
        if rtype in (2, 5, 12):
            return decode_name(packet, offset)[0]
        if rtype == 15 and len(rdata) > 2:
            pref = struct.unpack(">H", rdata[:2])[0]
            return f"{pref} {decode_name(packet, offset + 2)[0]}"
        if rtype == 16:
            parts, i = [], 0
            while i < len(rdata):
                ln = rdata[i]
                parts.append(rdata[i + 1:i + 1 + ln].decode("utf-8", "replace"))
                i += 1 + ln
            return "".join(parts)
        if rtype == 33 and len(rdata) > 6:
            prio, weight, port = struct.unpack(">HHH", rdata[:6])
            return f"{prio} {weight} {port} {decode_name(packet, offset + 6)[0]}"
        if rtype == 6:
            mname, nxt = decode_name(packet, offset)
            rname, nxt = decode_name(packet, nxt)
            serial = struct.unpack(">I", packet[nxt:nxt + 4])[0]
            return f"{mname} {rname} {serial}"
        if rtype == 257 and len(rdata) > 2:
            flags = rdata[0]
            tag_len = rdata[1]
            tag = rdata[2:2 + tag_len].decode("ascii", "replace")
            value = rdata[2 + tag_len:].decode("utf-8", "replace")
            return f'{flags} {tag} "{value}"'
    except Exception:
        pass
    return rdata.hex()


def build_rdata(record, zone_name=None):
    """record: dict with type/content/priority/port/weight. Returns bytes."""
    rtype = record["type"].upper()
    content = str(record["content"]).strip()
    if rtype == "A":
        return ipaddress.IPv4Address(content).packed
    if rtype == "AAAA":
        return ipaddress.IPv6Address(content).packed
    if rtype in ("NS", "CNAME", "PTR"):
        return encode_name(content)
    if rtype == "MX":
        return struct.pack(">H", int(record.get("priority") if record.get("priority") is not None else 10)) + encode_name(content)
    if rtype == "TXT":
        # Chunk on character boundaries so no chunk splits a UTF-8
        # sequence (each character-string must decode on its own).
        chunks, current = [], b""
        for ch in content:
            raw_ch = ch.encode("utf-8")
            if len(current) + len(raw_ch) > 255:
                chunks.append(current)
                current = b""
            current += raw_ch
        chunks.append(current)
        return b"".join(bytes([len(c)]) + c for c in chunks)
    if rtype == "SRV":
        return struct.pack(
            ">HHH",
            int(record.get("priority") or 0),
            int(record.get("weight") or 0),
            int(record.get("port") or 0),
        ) + encode_name(content)
    if rtype == "SOA":
        zone = normalize_name(zone_name or content)
        mname = f"ns1.{zone}"
        rname = f"hostmaster.{zone}"
        serial = int(record.get("priority") if record.get("priority") is not None else 2026010101)
        return (
            encode_name(mname) + encode_name(rname)
            + struct.pack(">IIIII", serial & 0xFFFFFFFF, 7200, 3600, 1209600, 300)
        )
    if rtype == "CAA":
        # content like: 0 issue "letsencrypt.org"  (quotes optional)
        parts = content.split(None, 2)
        if len(parts) == 3:
            flags, tag, value = int(parts[0]), parts[1], parts[2].strip().strip('"')
        else:
            flags, tag, value = 0, "issue", content.strip('"')
        if not 0 <= flags <= 255 or not tag or not value:
            raise DNSFormatError("bad CAA record")
        tag_b = tag.encode("ascii")
        if len(tag_b) > 255:
            raise DNSFormatError("bad CAA tag")
        return bytes([flags, len(tag_b)]) + tag_b + value.encode("utf-8")
    raise DNSFormatError(f"unsupported type {rtype}")


def build_response(query, rcode, answers, authority=None, authoritative=True):
    """answers/authority: list of (name, record_dict)."""
    flags = 0x8000 | (query.flags & 0x0110) | 0x0080  # QR + copy RD/CD + RA
    if authoritative:
        flags |= 0x0400
    flags |= rcode & 0x000F
    questions = query.questions
    authority = authority or []
    # Answer EDNS queries with an OPT record (our UDP size 1232, DO
    # echoed, extended rcode bits for BADVERS etc.).
    use_edns = getattr(query, "edns_bufsize", None) is not None or rcode > 15
    ar_count = 1 if use_edns else 0
    out = struct.pack(">HHHHHH", query.txid, flags, len(questions),
                      len(answers), len(authority), ar_count)
    for q in questions:
        out += encode_name(q.name) + struct.pack(
            ">HH", getattr(q, "qtype_code", TYPE_CODES.get(q.qtype, 1)),
            q.qclass)
    for name, record in answers + authority:
        rdata = build_rdata(record, zone_name=record.get("_zone"))
        ttl = record.get("ttl")
        out += encode_name(name) + struct.pack(
            ">HHIH", TYPE_CODES[record["type"].upper()], CLASS_IN,
            int(ttl if ttl is not None else 3600), len(rdata)) + rdata
    if use_edns:
        ext_rcode = (rcode >> 4) & 0xFF
        opt_ttl = (ext_rcode << 24) | (0x8000 if getattr(query, "edns_do", False) else 0)
        out += b"\x00" + struct.pack(">HHIH", 41, 1232, opt_ttl, 0)
    return out


def build_query_packet(name, qtype, txid=0x1234, rd=True, cd=False,
                       edns=False, do=False):
    flags = (0x0100 if rd else 0) | (0x0010 if cd else 0)
    code = qtype if isinstance(qtype, int) else TYPE_CODES.get(
        str(qtype).upper(), 1)
    packet = (
        struct.pack(">HHHHHH", txid, flags, 1, 0, 0, 1 if edns else 0)
        + encode_name(name)
        + struct.pack(">HH", code, CLASS_IN)
    )
    if edns:
        packet += b"\x00" + struct.pack(
            ">HHIH", 41, 1232, 0x8000 if do else 0, 0)
    return packet


def truncate_udp(packet, limit):
    """Amplification guard: if a UDP response exceeds `limit`, return a
    header+question-only response with the TC bit set (client retries TCP).
    """
    if len(packet) <= limit or len(packet) < 12:
        return packet
    txid, flags, qd, _an, _ns, _ar = struct.unpack(">HHHHHH", packet[:12])
    offset = 12
    try:
        for _ in range(qd):
            _name, offset = decode_name(packet, offset)
            offset += 4
    except DNSFormatError:
        offset = 12
        qd = 0
    header = struct.pack(">HHHHHH", txid, flags | 0x0200, qd, 0, 0, 0)  # TC
    return header + packet[12:offset]


def _rr_offsets(packet):
    """Yield (ttl_offset, ttl) for every RR in answer/authority/additional
    (skipping OPT). Raises DNSFormatError on malformed packets."""
    if len(packet) < 12:
        raise DNSFormatError("packet too short")
    _txid, _flags, qd, an, ns, ar = struct.unpack(">HHHHHH", packet[:12])
    offset = 12
    for _ in range(qd):
        _name, offset = decode_name(packet, offset)
        if offset + 4 > len(packet):
            raise DNSFormatError("truncated question")
        offset += 4
    for count in (an, ns, ar):
        for _ in range(count):
            _name, offset = decode_name(packet, offset)
            if offset + 10 > len(packet):
                raise DNSFormatError("truncated RR")
            rtype, _rclass, ttl, rdlen = struct.unpack(
                ">HHIH", packet[offset:offset + 10])
            if rtype != 41:
                yield offset + 4, ttl, rtype, offset + 10, rdlen
            offset += 10 + rdlen
            if offset > len(packet):
                raise DNSFormatError("truncated RDATA")


def patch_response_ttls(packet, elapsed_seconds, stale=False):
    """Decrement every RR TTL by elapsed (floor 0); stale answers get 0."""
    try:
        out = bytearray(packet)
        for ttl_offset, ttl, _rtype, _rdata_off, _rdlen in _rr_offsets(packet):
            new_ttl = 0 if stale else max(0, int(ttl - elapsed_seconds))
            out[ttl_offset:ttl_offset + 4] = struct.pack(">I", new_ttl)
        return bytes(out)
    except (DNSFormatError, struct.error):
        return packet


def response_negative_ttl(packet):
    """Negative-cache TTL from authority SOA: min(SOA TTL, SOA minimum),
    capped at 3600. None when no SOA present."""
    try:
        for _off, ttl, rtype, rdata_off, rdlen in _rr_offsets(packet):
            if rtype != 6:
                continue
            _mname, nxt = decode_name(packet, rdata_off)
            _rname, nxt = decode_name(packet, nxt)
            if nxt + 20 > rdata_off + rdlen:
                return None
            minimum = struct.unpack(">I", packet[nxt + 16:nxt + 20])[0]
            return max(0, min(int(ttl), int(minimum), 3600))
    except (DNSFormatError, struct.error):
        return None
    return None


def validate_upstream_response(packet, qname, qtype_code, qclass=CLASS_IN):
    """True only for a QR response whose question matches exactly."""
    try:
        if len(packet) < 12:
            return False
        _txid, flags, qd, _an, _ns, _ar = struct.unpack(">HHHHHH", packet[:12])
        if not flags & 0x8000 or qd != 1:
            return False
        name, offset = decode_name(packet, 12)
        if offset + 4 > len(packet):
            return False
        code, klass = struct.unpack(">HH", packet[offset:offset + 4])
        return (name == normalize_name(qname) and code == qtype_code
                and klass == qclass)
    except DNSFormatError:
        return False


def extended_rcode(packet):
    """Full rcode including EDNS extended bits (BADVERS = 16)."""
    if len(packet) < 12:
        return 0
    flags = struct.unpack(">H", packet[2:4])[0]
    rcode = flags & 0x000F
    try:
        _txid, _f, qd, an, ns, ar = struct.unpack(">HHHHHH", packet[:12])
        offset = 12
        for _ in range(qd):
            _n, offset = decode_name(packet, offset)
            offset += 4
        for count in (an, ns, ar):
            for _ in range(count):
                _n, offset = decode_name(packet, offset)
                if offset + 10 > len(packet):
                    return rcode
                rtype, _rc, ttl, rdlen = struct.unpack(
                    ">HHIH", packet[offset:offset + 10])
                if rtype == 41:
                    return rcode | (((ttl >> 24) & 0xFF) << 4)
                offset += 10 + rdlen
    except (DNSFormatError, struct.error):
        pass
    return rcode
