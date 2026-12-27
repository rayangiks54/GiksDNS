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
RCODE_NAMES = {0: "NOERROR", 1: "FORMERR", 2: "SERVFAIL", 3: "NXDOMAIN", 5: "REFUSED"}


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
        raw = label.encode("idna") if any(ord(c) > 127 for c in label) else label.encode("ascii")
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
        if len(labels) > 127:
            raise DNSFormatError("too many labels")
    return ".".join(labels).lower(), (next_offset if jumped else offset)


class Question:
    def __init__(self, name, qtype, qclass=CLASS_IN):
        self.name = normalize_name(name)
        self.qtype = qtype  # string like "A"
        self.qclass = qclass


class Query:
    def __init__(self, txid, flags, questions, raw, edns_bufsize=None):
        self.txid = txid
        self.flags = flags
        self.questions = questions
        self.raw = raw
        self.rd = bool(flags & 0x0100)
        self.cd = bool(flags & 0x0010)  # checking-disabled, copied to replies
        self.edns_bufsize = edns_bufsize  # advertised UDP size, if EDNS OPT sent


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
        questions.append(Question(name, CODE_TYPES.get(qtype_code, str(qtype_code)), qclass))
    # Best-effort EDNS OPT scan (additional section): the OPT record's CLASS
    # field is the requester's advertised UDP payload size. Malformed
    # trailing records must not reject an otherwise valid question.
    edns_bufsize = None
    try:
        for _ in range(an + ns + ar):
            _name, offset = decode_name(packet, offset)
            if offset + 10 > len(packet):
                break
            rtype, rclass, _ttl, rdlen = struct.unpack(
                ">HHIH", packet[offset:offset + 10])
            offset += 10 + rdlen
            if rtype == 41:  # OPT
                edns_bufsize = rclass
    except DNSFormatError:
        pass
    return Query(txid, flags, questions, packet, edns_bufsize)


def parse_response_meta(packet):
    """Return (rcode, answer_count, min_answer_ttl or None, answers list of dicts)."""
    if len(packet) < 12:
        raise DNSFormatError("packet too short")
    _txid, flags, qd, an, ns, _ar = struct.unpack(">HHHHHH", packet[:12])
    rcode = flags & 0x000F
    offset = 12
    for _ in range(qd):
        _name, offset = decode_name(packet, offset)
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
        return struct.pack(">H", int(record.get("priority") or 10)) + encode_name(content)
    if rtype == "TXT":
        raw = content.encode("utf-8")
        out = b""
        for i in range(0, max(len(raw), 1), 255):
            chunk = raw[i:i + 255]
            out += bytes([len(chunk)]) + chunk
        return out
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
        serial = int(record.get("priority") or 2026010101)
        return (
            encode_name(mname) + encode_name(rname)
            + struct.pack(">IIIII", serial, 7200, 3600, 1209600, 3600)
        )
    if rtype == "CAA":
        # content like: 0 issue "letsencrypt.org"  (quotes optional)
        parts = content.split(None, 2)
        if len(parts) == 3:
            flags, tag, value = int(parts[0]), parts[1], parts[2].strip().strip('"')
        else:
            flags, tag, value = 0, "issue", content.strip('"')
        tag_b = tag.encode("ascii")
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
    out = struct.pack(">HHHHHH", query.txid, flags, len(questions), len(answers), len(authority), 0)
    for q in questions:
        out += encode_name(q.name) + struct.pack(
            ">HH", TYPE_CODES.get(q.qtype, 1), q.qclass)
    for name, record in answers + authority:
        rdata = build_rdata(record, zone_name=record.get("_zone"))
        out += encode_name(name) + struct.pack(
            ">HHIH", TYPE_CODES[record["type"].upper()], CLASS_IN,
            int(record.get("ttl") or 3600), len(rdata)) + rdata
    return out


def build_query_packet(name, qtype, txid=0x1234, rd=True):
    flags = 0x0100 if rd else 0
    return (
        struct.pack(">HHHHHH", txid, flags, 1, 0, 0, 0)
        + encode_name(name)
        + struct.pack(">HH", TYPE_CODES.get(qtype.upper(), 1), CLASS_IN)
    )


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
