"""Input validation for zones, records and settings."""
import ipaddress
import re

RECORD_TYPES = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA", "PTR"]
_LABEL = re.compile(r"^(?!-)[a-z0-9-]{1,63}(?<!-)$")
_HOST_LABEL = re.compile(r"^(\*|_?[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)$")


class ValidationError(Exception):
    pass


def validate_domain(name, allow_wildcard=False):
    if not isinstance(name, str):
        raise ValidationError("نام دامنه معتبر نیست / invalid domain name")
    name = name.strip().rstrip(".").lower()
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
    if name is None:
        name = "@"
    if not isinstance(name, str):
        raise ValidationError("invalid record name")
    name = name.strip().rstrip(".").lower() or "@"
    if name == "@":
        return name
    if len(name) > 253:
        raise ValidationError("record name too long")
    labels = name.split(".")
    for i, label in enumerate(labels):
        if label == "*" and i != 0:
            raise ValidationError("wildcard * is only allowed as the leftmost label")
        if not _HOST_LABEL.match(label):
            raise ValidationError(f"invalid record name label: {label!r}")
    return name


def validate_hostname(content):
    if not isinstance(content, str):
        raise ValidationError("hostname is required / too long")
    content = content.strip().rstrip(".").lower()
    if not content or len(content) > 253:
        raise ValidationError("hostname is required / too long")
    for label in content.split("."):
        if not _LABEL.match(label):
            raise ValidationError(f"invalid hostname: {content!r}")
    return content


def _int_field(value, field, lo, hi, default=None):
    if value is None or value == "":
        if default is not None:
            return default
        raise ValidationError(f"{field} is required")
    if isinstance(value, bool):
        raise ValidationError(f"{field} must be a number")
    try:
        if isinstance(value, float):
            if value != value or value in (float("inf"), float("-inf")) \
                    or not value.is_integer():
                raise ValidationError(f"{field} must be a whole number")
        value = int(value)
    except (TypeError, ValueError, OverflowError):
        raise ValidationError(f"{field} must be a number")
    if not lo <= value <= hi:
        raise ValidationError(f"{field} must be between {lo} and {hi}")
    return value


def validate_record(data):
    """Return cleaned record dict or raise ValidationError."""
    if not isinstance(data, dict):
        raise ValidationError("record must be an object")
    if not isinstance(data.get("type"), str):
        raise ValidationError("unsupported record type")
    rtype = data["type"].upper()
    if rtype not in RECORD_TYPES:
        raise ValidationError(f"unsupported record type: {rtype!r}")
    name = validate_record_name(data.get("name"))
    if not isinstance(data.get("content"), str):
        raise ValidationError("content is required")
    content = data["content"].strip()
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
        if "%" in content:
            raise ValidationError("AAAA record must not contain a zone id")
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
        if len(content.encode("utf-8")) > 4096:
            raise ValidationError("TXT content too long")
        if any(ord(c) < 32 or ord(c) == 127 for c in content):
            raise ValidationError("TXT content must not contain control characters")
    elif rtype == "CAA":
        parts = content.split(None, 2)
        if len(parts) != 3 or not parts[0].isdigit() or not 0 <= int(parts[0]) <= 255 \
                or parts[1] not in ("issue", "issuewild", "iodef") \
                or not parts[2].strip().strip(chr(34)) \
                or any(ord(c) < 32 or ord(c) == 127 for c in content) \
                or chr(34) in parts[2].strip().strip(chr(34)):
            raise ValidationError('CAA content must look like: 0 issue "letsencrypt.org"')
        content = f'{int(parts[0])} {parts[1]} "{parts[2].strip().strip(chr(34))}"'

    return {
        "name": name, "type": rtype, "content": content, "ttl": ttl,
        "priority": priority, "port": port, "weight": weight,
    }


def validate_cidr(value):
    if not isinstance(value, str):
        raise ValidationError(f"invalid CIDR: {value!r}")
    value = value.strip()
    try:
        return str(ipaddress.ip_network(value, strict=False))
    except ValueError:
        raise ValidationError(f"invalid CIDR: {value!r}")


def validate_ip(value):
    try:
        if not isinstance(value, str):
            raise ValueError("not a string")
        return str(ipaddress.ip_address(value.strip()))
    except ValueError:
        raise ValidationError(f"invalid IP address: {value!r}")


def validate_username(username):
    if not isinstance(username, str):
        raise ValidationError("username must be 3-32 chars: letters, digits, _ . -")
    username = username.strip()
    if not re.match(r"^[A-Za-z0-9_.-]{3,32}$", username):
        raise ValidationError("username must be 3-32 chars: letters, digits, _ . -")
    return username


def validate_password(password):
    if not isinstance(password, str) or not 8 <= len(password) <= 1024:
        raise ValidationError("password must be 8-1024 characters")
    return password
