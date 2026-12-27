"""Password hashing, TOTP 2FA, tokens. Stdlib only."""
import base64
import hashlib
import hmac
import secrets
import struct
import time
import urllib.parse

PBKDF2_ITERATIONS = 260_000


def hash_password(password):
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password, stored):
    try:
        algo, iterations, salt_hex, digest_hex = stored.split("$")
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iterations)
        if not 1000 <= iterations <= 2_000_000 \
                or len(salt_hex) > 128 or len(digest_hex) > 256:
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt_hex), iterations)
        return hmac.compare_digest(digest.hex(), digest_hex)
    except Exception:
        return False


def new_token(nbytes=32):
    return secrets.token_urlsafe(nbytes)


def hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


# --- TOTP (RFC 6238) -------------------------------------------------------

def generate_totp_secret():
    return base64.b32encode(secrets.token_bytes(20)).decode().rstrip("=")


def _totp_at(secret, counter):
    key = base64.b32decode(secret + "=" * (-len(secret) % 8))
    msg = struct.pack(">Q", counter)
    digest = hmac.new(key, msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return f"{code % 1_000_000:06d}"


def verify_totp(secret, code, window=1):
    return verify_totp_counter(secret, code, window) is not None


def verify_totp_counter(secret, code, window=1):
    """Return the matched time counter (for replay protection) or None.
    Never raises on malformed stored secrets."""
    if not secret or not code:
        return None
    code = str(code).strip()
    if not code.isdigit() or len(code) != 6:
        return None
    counter = int(time.time()) // 30
    try:
        for delta in range(-window, window + 1):
            if hmac.compare_digest(
                    _totp_at(secret, counter + delta), code):
                return counter + delta
    except Exception:
        return None
    return None


def totp_uri(secret, username, issuer="GiksDNS"):
    label = urllib.parse.quote(f"{issuer}:{username}", safe="")
    query = urllib.parse.urlencode(
        {"secret": secret, "issuer": issuer, "digits": 6, "period": 30})
    return f"otpauth://totp/{label}?{query}"
