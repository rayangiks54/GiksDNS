"""Input validation for zones, records and settings."""
import ipaddress
import re

RECORD_TYPES = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA", "PTR"]
_LABEL = re.compile(r"^(?!-)[a-z0-9-]{1,63}(?<!-)$")
_HOST_LABEL = re.compile(r"^(\*|_?[a-z0-9]([a-z0-9-]*[a-z0-9])?)$")


class ValidationError(Exception):
    pass


def validate_domain(name, allow_wildcard=False):
    name = (name or "").strip().rstrip(".").lower()
    if not name or len(name) > 253 or "." not in name:
        raise ValidationError("نام دامنه معتبر نیست / invalid domain name")
    labels = name.split(".")
    for i, label in enumerate(labels):
        if allow_wildcard and label == "*" and i == 0:
            continue
        if not _LABEL.match(label):
            raise ValidationError(f"invalid domain label: {label!r}")
    if labels[-1].isdigit():
        raise ValidationError("TLD cannot be numeric")
    return name


def validate_record_name(name):
    """Relative record name inside a zone: '@', 'www', '_minecraft._tcp', '*'."""
    name = (name or "@").strip().rstrip(".").lower() or "@"
    if name == "@":
        return name
    if len(name) > 253:
        raise ValidationError("record name too long")
    for label in name.split("."):
        if not _HOST_LABEL.match(label):
            raise ValidationError(f"invalid record name label: {label!r}")
    return name


def validate_hostname(content):
    content = (content or "").strip().rstrip(".").lower()
    if not content:
        raise ValidationError("hostname is required")
    for label in content.split("."):
        if not _LABEL.match(label):
            raise ValidationError(f"invalid hostname: {content!r}")
    return content


def _int_field(value, field, lo, hi, default=None):
    if value is None or value == "":
        if default is not None:
            return default
        raise ValidationError(f"{field} is required")
    try:
        value = int(value)
    except (TypeError, ValueError):
        raise ValidationError(f"{field} must be a number")
    if not lo <= value <= hi:
        raise ValidationError(f"{field} must be between {lo} and {hi}")
    return value


def validate_record(data):
    """Return cleaned record dict or raise ValidationError."""
    rtype = str(data.get("type") or "").upper()
    if rtype not in RECORD_TYPES:
        raise ValidationError(f"unsupported record type: {rtype!r}")
    name = validate_record_name(data.get("name"))
    content = str(data.get("content") or "").strip()
    if not content:
        raise ValidationError("content is required")
    ttl = _int_field(data.get("ttl"), "ttl", 30, 604800, default=3600)
    priority = port = weight = None

    if rtype == "A":
        try:
            content = str(ipaddress.IPv4Address(content))
        except ValueError:
            raise ValidationError("A record content must be a valid IPv4 address")
    elif rtype == "AAAA":
        try:
            content = str(ipaddress.IPv6Address(content))
        except ValueError:
            raise ValidationError("AAAA record content must be a valid IPv6 address")
    elif rtype in ("CNAME", "NS", "PTR"):
        content = validate_hostname(content)
        if rtype == "CNAME" and name == "@":
            raise ValidationError("CNAME is not allowed at the zone apex (@)")
    elif rtype == "MX":
        content = validate_hostname(content)
        priority = _int_field(data.get("priority"), "priority", 0, 65535, default=10)
    elif rtype == "SRV":
        content = validate_hostname(content)
        priority = _int_field(data.get("priority"), "priority", 0, 65535, default=0)
        weight = _int_field(data.get("weight"), "weight", 0, 65535, default=0)
        port = _int_field(data.get("port"), "port", 1, 65535)
    elif rtype == "TXT":
        if len(content) > 4096:
            raise ValidationError("TXT content too long")
    elif rtype == "CAA":
        parts = content.split(None, 2)
        if len(parts) != 3 or not parts[0].isdigit() or parts[1] not in ("issue", "issuewild", "iodef"):
            raise ValidationError('CAA content must look like: 0 issue "letsencrypt.org"')
        content = f'{int(parts[0])} {parts[1]} "{parts[2].strip().strip(chr(34))}"'

    return {
        "name": name, "type": rtype, "content": content, "ttl": ttl,
        "priority": priority, "port": port, "weight": weight,
    }


def validate_cidr(value):
    value = (value or "").strip()
    try:
        return str(ipaddress.ip_network(value, strict=False))
    except ValueError:
        raise ValidationError(f"invalid CIDR: {value!r}")


def validate_ip(value):
    try:
        return str(ipaddress.ip_address((value or "").strip()))
    except ValueError:
        raise ValidationError(f"invalid IP address: {value!r}")


def validate_username(username):
    username = (username or "").strip()
    if not re.match(r"^[A-Za-z0-9_.-]{3,32}$", username):
        raise ValidationError("username must be 3-32 chars: letters, digits, _ . -")
    return username


def validate_password(password):
    if not password or len(password) < 8:
        raise ValidationError("password must be at least 8 characters")
    return password
