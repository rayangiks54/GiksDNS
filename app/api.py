"""HTTP API + static panel + DoH + DDNS. Stdlib http.server only."""
import base64
import hashlib
import hmac
import ipaddress
import json
import math
import mimetypes
import os
import platform
import re
import shutil
import secrets
import socket
import struct
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import alerts, auth, dns_wire, health
from .resolver import POLICY_CATEGORY_KEYS, default_policy, parse_policy_row
from .smartdns import CATEGORY_KEYS
from .validation import (
    ValidationError, validate_cidr, validate_domain, validate_hostname,
    validate_ip, validate_password, validate_record, validate_record_name,
    validate_username,
)

VERSION_FALLBACK = "0.6.0"
MAX_BODY_BYTES = 5 * 1024 * 1024
SESSION_TTL = 7 * 24 * 3600
PORTAL_SESSION_TTL = 30 * 24 * 3600
ROLES = ("admin", "operator", "viewer")


def load_version():
    for path in ("VERSION", os.path.join(os.path.dirname(__file__), "..", "VERSION")):
        try:
            with open(path) as fh:
                return fh.read().strip()
        except OSError:
            continue
    return VERSION_FALLBACK



# -- live log enrichment (v0.3.2) -------------------------------------------
# One classification for every query row, shared by /queries, the
# dashboard feed, portal status and the SSE stream, so the panel can
# colour blocked / refused / smart / cache / error / normal consistently.
QUERY_CATEGORIES = ("blocked", "refused", "smart", "cache", "error", "normal")

_CATEGORY_SQL = (
    "CASE WHEN q.blocked=1 OR q.result IN ('BLOCKED','BLOCKED_POLICY')"
    " THEN 'blocked'"
    " WHEN q.result IN ('REFUSED','WHITELIST_REFUSED','RATE_LIMITED')"
    " THEN 'refused'"
    " WHEN q.result='SMART' THEN 'smart'"
    " WHEN q.result IN ('CACHE','STALE') THEN 'cache'"
    " WHEN q.result IN ('SERVFAIL','FORMERR') THEN 'error'"
    " ELSE 'normal' END")

# Username resolved from the registered subscriber IP in ONE join (the
# MIN(id) subquery keeps exactly one row even if an IP was registered
# twice); idx_subscriber_ips_ip makes it cheap. No N+1.
_QUERY_SELECT = (
    "SELECT q.*, s.username AS username, s.name AS subscriber_name,"
    " cn.name AS client_name"
    " FROM query_log q"
    " LEFT JOIN subscriber_ips si ON si.id = ("
    "   SELECT MIN(si2.id) FROM subscriber_ips si2 WHERE si2.ip = q.client_ip)"
    " LEFT JOIN subscribers s ON s.id = si.subscriber_id"
    " LEFT JOIN client_names cn ON cn.ip = q.client_ip")
_SNI_SELECT = (
    "SELECT n.*, s.username AS username, s.name AS subscriber_name,"
    " cn.name AS client_name"
    " FROM sni_log n"
    " LEFT JOIN subscriber_ips si ON si.id = ("
    "   SELECT MIN(si2.id) FROM subscriber_ips si2 WHERE si2.ip = n.client_ip)"
    " LEFT JOIN subscribers s ON s.id = si.subscriber_id"
    " LEFT JOIN client_names cn ON cn.ip = n.client_ip")


def classify_query(row):
    result = (row.get("result") or "").upper()
    if row.get("blocked") or result in ("BLOCKED", "BLOCKED_POLICY"):
        return "blocked"
    if result in ("REFUSED", "WHITELIST_REFUSED", "RATE_LIMITED"):
        return "refused"
    if result == "SMART":
        return "smart"
    if result in ("CACHE", "STALE"):
        return "cache"
    if result in ("SERVFAIL", "FORMERR"):
        return "error"
    return "normal"


def enrich_query(row):
    row = dict(row)
    row.setdefault("username", None)
    row.setdefault("subscriber_name", None)
    row.setdefault("client_name", None)
    row["category"] = classify_query(row)
    return row


def enrich_sni(row):
    row = dict(row)
    row.setdefault("username", None)
    row.setdefault("subscriber_name", None)
    row.setdefault("client_name", None)
    return row


class ApiError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


class App:
    """Holds shared state; the handler delegates here (easier to test)."""

    def __init__(self, db, engine, secret, static_dir, started_at=None):
        self.db = db
        self.engine = engine
        self.secret = secret
        self.static_dir = static_dir
        self.started_at = started_at or time.time()
        self.version = load_version()
        self.login_failures = {}  # (ip, username) -> [timestamps]
        self.portal_login_failures = {}
        # Cap concurrent SSE live-log streams; each polls the DB.
        self.sse_semaphore = threading.BoundedSemaphore(20)
        # v0.4.0 update check: (checked_at, payload), 6h cache.
        self.update_cache = None
        self.update_lock = threading.Lock()

    # -- auth helpers ---------------------------------------------------------
    def csrf_for(self, session_token):
        return hmac.new(self.secret.encode(), session_token.encode(),
                        hashlib.sha256).hexdigest()

    def create_session(self, user_id):
        token = auth.new_token()
        self.db.execute(
            "INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)",
            (auth.hash_token(token), user_id, time.time() + SESSION_TTL, time.time()))
        return token

    def user_from_session(self, token):
        if not token:
            return None
        row = self.db.query_one(
            "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id"
            " WHERE s.token_hash=? AND s.expires_at>?",
            (auth.hash_token(token), time.time()))
        return row

    def user_from_api_key(self, key):
        if not key:
            return None
        row = self.db.query_one(
            "SELECT u.*, k.id AS key_id FROM api_keys k JOIN users u ON u.id=k.user_id"
            " WHERE k.key_hash=?", (auth.hash_token(key),))
        if row:
            self.db.execute("UPDATE api_keys SET last_used_at=? WHERE id=?",
                            (time.time(), row["key_id"]))
        return row

    @staticmethod
    def public_user(user):
        return {"id": user["id"], "username": user["username"], "role": user["role"],
                "totp_enabled": bool(user.get("totp_enabled"))}


def require_role(user, *roles):
    if user["role"] not in roles:
        raise ApiError(403, "forbidden", "دسترسی کافی ندارید / insufficient permissions")


def make_handler(app):
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        server_version = "GiksDNS"
        # Idle keep-alive / slow-body sockets must not pin threads forever.
        timeout = 30

        # -- plumbing ---------------------------------------------------------
        def log_message(self, *args):
            pass

        def setup(self):
            super().setup()
            self._raw_body = None
            self._body_error = None

        def handle_one_request(self):
            # One Handler instance serves every request on a keep-alive
            # connection: per-request state MUST reset here, not only in
            # setup() (which runs once per connection). Forgetting this
            # was the v0.3.0 poisoning bug in another form.
            self._raw_body = None
            self._body_error = None
            super().handle_one_request()

        def handle_expect_100(self):
            # We always read the body (see _read_body), so accept it.
            self.send_response_only(100)
            self.end_headers()
            return True

        def send_error(self, code, message=None, explain=None):
            # BaseHTTPRequestHandler's default is an HTML page (the bare
            # "HTTP 501" users saw). Always answer JSON and close: a
            # malformed request line means the byte stream is desynced,
            # so this connection can never be reused safely.
            self.close_connection = True
            try:
                body = json.dumps({"error": {
                    "code": "bad_request" if code < 500 else "internal",
                    "message": message or self.responses.get(code, ("error",))[0],
                }}).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Connection", "close")
                self.end_headers()
                if getattr(self, "command", None) != "HEAD":
                    self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass

        def do_GET(self):
            self._dispatch("GET")

        def do_HEAD(self):
            # Route like GET; _send suppresses the body for HEAD.
            self._dispatch("GET")

        def do_POST(self):
            self._dispatch("POST")

        def do_PUT(self):
            self._dispatch("PUT")

        def do_PATCH(self):
            self._dispatch("PATCH")

        def do_DELETE(self):
            self._dispatch("DELETE")

        def do_OPTIONS(self):
            self._dispatch("OPTIONS")

        def do_TRACE(self):
            self._dispatch("TRACE")

        def do_CONNECT(self):
            self._dispatch("CONNECT")

        @property
        def client_ip(self):
            # Behind Caddy the real IP arrives in X-Forwarded-For.
            forwarded = self.headers.get("X-Forwarded-For", "")
            if forwarded:
                return forwarded.split(",")[0].strip()
            return self.client_address[0]

        def _send(self, status, body, content_type="application/json", headers=None):
            if isinstance(body, (dict, list)):
                body = json.dumps(body, ensure_ascii=False).encode()
            elif isinstance(body, str):
                body = body.encode()
            try:
                self.send_response(status)
                self.send_header("Content-Type", content_type)
                self.send_header("Content-Length", str(len(body)))
                self.send_header("X-Content-Type-Options", "nosniff")
                self.send_header("X-Frame-Options", "DENY")
                self.send_header("Referrer-Policy", "no-referrer")
                if self.close_connection:
                    self.send_header("Connection", "close")
                for key, value in (headers or {}).items():
                    if isinstance(value, (list, tuple)):
                        for item in value:
                            self.send_header(key, item)
                    else:
                        self.send_header(key, value)
                self.end_headers()
                if self.command != "HEAD":
                    self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

        def _error(self, err):
            payload = {"error": {"code": err.code, "message": err.message}}
            if err.code == "csrf":
                # The session is valid, only the token was stale/missing.
                # Hand the caller the current token so it can retry once
                # instead of failing until a full page reload. Cross-origin
                # attackers cannot read this response (no CORS headers).
                token = self._session_token()
                if token and app.user_from_session(token):
                    payload["csrf_token"] = app.csrf_for(token)
            self._send(err.status, payload)

        def _read_body(self):
            """Read the request body exactly once, before any auth/routing.

            v0.3.0 authenticated first: a 401/403/404 reply left the JSON
            body unread in the socket, so the next request reusing the
            keep-alive connection (browser or Caddy's pool) had its
            request line parsed out of leftover JSON -> bare HTML
            400/501, and the user had to click again. Reading first
            makes every error path safe for connection reuse.
            """
            if self._raw_body is not None:
                return self._raw_body
            if self._body_error is not None:
                raise self._body_error
            try:
                transfer = (self.headers.get("Transfer-Encoding") or "").lower()
                if "chunked" in transfer:
                    self._raw_body = self._read_chunked()
                    return self._raw_body
                raw_length = self.headers.get("Content-Length")
                if raw_length is None or raw_length.strip() == "":
                    self._raw_body = b""
                    return self._raw_body
                try:
                    length = int(raw_length)
                except ValueError:
                    self.close_connection = True
                    raise ApiError(400, "bad_request", "invalid Content-Length")
                if length < 0:
                    self.close_connection = True
                    raise ApiError(400, "bad_request", "invalid Content-Length")
                if length > MAX_BODY_BYTES:
                    # Do not drain an unbounded body; close after replying.
                    self.close_connection = True
                    raise ApiError(413, "too_large", "request body too large")
                self._raw_body = self.rfile.read(length) if length else b""
                if len(self._raw_body) < length:
                    self.close_connection = True
                return self._raw_body
            except ApiError as err:
                self._body_error = err
                raise
            except (BrokenPipeError, ConnectionResetError, TimeoutError, OSError):
                self.close_connection = True
                self._body_error = ApiError(400, "bad_request",
                                            "could not read request body")
                raise self._body_error

        def _read_chunked(self):
            chunks, total = [], 0
            while True:
                line = self.rfile.readline(65536)
                if not line:
                    self.close_connection = True
                    raise ApiError(400, "bad_request", "truncated chunked body")
                try:
                    size = int(line.split(b";")[0].strip(), 16)
                except ValueError:
                    self.close_connection = True
                    raise ApiError(400, "bad_request", "invalid chunk size")
                if size == 0:
                    # Trailer headers end with a blank line.
                    while True:
                        trailer = self.rfile.readline(65536)
                        if trailer in (b"\r\n", b"\n", b""):
                            break
                    return b"".join(chunks)
                total += size
                if total > MAX_BODY_BYTES:
                    self.close_connection = True
                    raise ApiError(413, "too_large", "request body too large")
                data = self.rfile.read(size)
                if len(data) < size:
                    self.close_connection = True
                    raise ApiError(400, "bad_request", "truncated chunked body")
                chunks.append(data)
                self.rfile.read(2)  # trailing CRLF

        def _body_json(self):
            raw = self._read_body()
            if not raw.strip():
                return {}
            try:
                parsed = json.loads(raw)
            except (json.JSONDecodeError, UnicodeDecodeError):
                raise ApiError(400, "bad_json", "invalid JSON body")
            if not isinstance(parsed, dict):
                raise ApiError(400, "bad_json", "JSON body must be an object")
            return parsed

        @staticmethod
        def _safe_int(value, default, lo=None, hi=None):
            try:
                number = int(float(value))
            except (TypeError, ValueError):
                return default
            if lo is not None:
                number = max(lo, number)
            if hi is not None:
                number = min(hi, number)
            return number

        def _cookie(self, name):
            for part in self.headers.get("Cookie", "").split(";"):
                part = part.strip()
                if part.startswith(name + "="):
                    return part.split("=", 1)[1]
            return None

        def _session_token(self):
            return self._cookie("giksdns_session")

        def _csrf_cookie_header(self, session_token):
            # Double-submit cookie (readable by JS, unlike the session
            # cookie) so the panel can always recover the current token
            # after a reload/restart instead of sending a stale one.
            secure = "; Secure" if self.headers.get(
                "X-Forwarded-Proto") == "https" else ""
            return (f"giksdns_csrf={app.csrf_for(session_token)}; Path=/;"
                    f" SameSite=Lax; Max-Age={SESSION_TTL}{secure}")

        def _authenticate(self, csrf_required=True):
            api_key = self.headers.get("X-API-Key") or ""
            authz = self.headers.get("Authorization", "")
            if not api_key and authz.startswith("Bearer "):
                api_key = authz[7:]
            if api_key:
                user = app.user_from_api_key(api_key)
                if not user:
                    raise ApiError(401, "unauthorized", "invalid API key")
                return user
            token = self._session_token()
            user = app.user_from_session(token)
            if not user:
                raise ApiError(401, "unauthorized", "login required")
            if csrf_required and self.command in ("POST", "PUT", "PATCH", "DELETE"):
                sent = self.headers.get("X-CSRF-Token", "")
                expected = app.csrf_for(token)
                # Header must carry the token; the double-submit cookie
                # must agree with it when present (defense in depth, and
                # it lets a client that lost its in-memory token recover
                # by echoing the cookie value).
                cookie_token = self._cookie("giksdns_csrf") or ""
                if not (hmac.compare_digest(sent, expected)
                        or (sent and hmac.compare_digest(sent, cookie_token)
                            and hmac.compare_digest(cookie_token, expected))):
                    raise ApiError(403, "csrf", "missing or invalid CSRF token")
            return user

        # -- routing ----------------------------------------------------------
        def _dispatch(self, method):
            parsed = urlparse(self.path)
            path = parsed.path.rstrip("/") or "/"
            query = {k: v[0] for k, v in parse_qs(parsed.query).items()}
            try:
                # Consume the body FIRST, whatever happens later (auth
                # failure, 404, wrong method): an unread body poisons
                # the keep-alive connection for the next request.
                self._read_body()
                if method == "OPTIONS":
                    return self._send(200, {"ok": True}, headers={
                        "Allow": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS"})
                if method in ("TRACE", "CONNECT"):
                    return self._send(405, {"error": {
                        "code": "method_not_allowed",
                        "message": f"method {method} not allowed"}}, headers={
                        "Allow": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS"})
                if path in ("/", "/portal") or path.startswith("/static/") or path in ("/app.js", "/app.css"):
                    if method != "GET":
                        raise ApiError(405, "method_not_allowed",
                                       "method not allowed")
                    return self._static(path)
                if path == "/ddns/update":
                    return self._ddns_update(query)
                if path == "/dns-query":
                    return self._doh(method, query)
                if path == "/metrics" and method == "GET":
                    return self._metrics()
                if path.startswith("/api/v1/"):
                    # PATCH is a partial PUT for every resource handler.
                    return self._api("PUT" if method == "PATCH" else method,
                                     path[len("/api/v1"):], query)
                raise ApiError(404, "not_found", "not found")
            except ApiError as err:
                self._error(err)
            except ValidationError as err:
                self._error(ApiError(422, "validation", str(err)))
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True
            except (ValueError, TypeError, AttributeError, KeyError) as err:
                # Malformed client input (wrong JSON types, non-numeric
                # ids/limits) is a 422, never a bare 500.
                self._error(ApiError(422, "validation",
                                     f"invalid input: {err}"))
            except Exception as err:  # never leak stack traces to clients
                self._error(ApiError(500, "internal", f"internal error: {err}"))

        def _static(self, path):
            name = ("index.html" if path == "/" else
                    "portal.html" if path == "/portal" else
                    path.lstrip("/").removeprefix("static/"))
            if ".." in name or name.startswith("/"):
                raise ApiError(404, "not_found", "not found")
            full = os.path.join(app.static_dir, name)
            if not os.path.isfile(full):
                raise ApiError(404, "not_found", "not found")
            with open(full, "rb") as fh:
                data = fh.read()
            ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
            self._send(200, data, ctype + "; charset=utf-8" if ctype.startswith("text") or "javascript" in ctype else ctype,
                       {"Cache-Control": "no-cache"})

        # -- API --------------------------------------------------------------
        def _api(self, method, path, query):
            db = app.db
            # Public endpoints
            if path == "/health" and method == "GET":
                return self._send(200, {"status": "ok", "version": app.version})
            if path == "/auth/login" and method == "POST":
                return self._login()
            if path == "/auth/logout" and method == "POST":
                token = self._session_token()
                if token:
                    db.execute("DELETE FROM sessions WHERE token_hash=?",
                               (auth.hash_token(token),))
                return self._send(200, {"ok": True}, headers={
                    "Set-Cookie": [
                        "giksdns_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
                        "giksdns_csrf=; Path=/; Max-Age=0; SameSite=Lax"]})

            seg = [s for s in path.split("/") if s]
            if seg and seg[0] == "portal":
                return self._portal(method, seg)
            user = self._authenticate()
            body = self._body_json() if method in ("POST", "PUT", "DELETE") else {}

            if path == "/auth/me" and method == "GET":
                token = self._session_token()
                headers = ({"Set-Cookie": self._csrf_cookie_header(token)}
                           if token else None)
                return self._send(200, {
                    "user": app.public_user(user),
                    "csrf_token": app.csrf_for(token) if token else None},
                    headers=headers)
            if path == "/auth/totp/setup" and method == "POST":
                secret = auth.generate_totp_secret()
                db.execute("UPDATE users SET totp_secret=? WHERE id=?", (secret, user["id"]))
                return self._send(200, {"secret": secret,
                                        "otpauth_url": auth.totp_uri(secret, user["username"])})
            if path == "/auth/totp/enable" and method == "POST":
                row = db.query_one("SELECT totp_secret FROM users WHERE id=?", (user["id"],))
                if not row or not auth.verify_totp(row["totp_secret"], body.get("code")):
                    raise ApiError(422, "totp", "کد دومرحله‌ای نادرست است / invalid TOTP code")
                db.execute("UPDATE users SET totp_enabled=1 WHERE id=?", (user["id"],))
                db.audit(user, "auth.totp_enable", "", self.client_ip)
                return self._send(200, {"ok": True})
            if path == "/auth/totp/disable" and method == "POST":
                row = db.query_one("SELECT password_hash FROM users WHERE id=?", (user["id"],))
                if not auth.verify_password(body.get("password") or "", row["password_hash"]):
                    raise ApiError(422, "password", "رمز عبور نادرست است / wrong password")
                db.execute("UPDATE users SET totp_enabled=0, totp_secret=NULL WHERE id=?",
                           (user["id"],))
                db.audit(user, "auth.totp_disable", "", self.client_ip)
                return self._send(200, {"ok": True})

            if path == "/dashboard" and method == "GET":
                return self._send(200, self._dashboard())
            if path == "/analytics" and method == "GET":
                return self._send(200, self._analytics(query.get("hours", 24)))
            if path == "/analytics/history" and method == "GET":
                return self._send(200, self._analytics_history(
                    query.get("days", 7)))
            if path == "/system" and method == "GET":
                return self._send(200, self._system_info())
            if path == "/system/resources" and method == "GET":
                return self._send(200, self._system_resources())
            if path == "/system/cache/flush" and method == "POST":
                require_role(user, "admin", "operator")
                flushed = app.engine.resolver.cache.clear()
                db.audit(user, "system.cache_flush", f"flushed={flushed}",
                         self.client_ip)
                return self._send(200, {"ok": True, "flushed": flushed})
            if path == "/system/update-check" and method == "GET":
                return self._send(200, self._update_check())
            if path == "/upstreams/test" and method == "POST":
                ups = self._as_list(body.get("upstreams"))
                for up in ups:
                    validate_ip(up)
                return self._send(200, {
                    "results": app.engine.resolver.test_upstreams(ups)})
            if path == "/events" and method == "GET":
                return self._events(query)
            if path == "/queries" and method == "GET":
                return self._queries(query)
            if path == "/audit" and method == "GET":
                require_role(user, "admin", "operator")
                limit = self._safe_int(query.get("limit", 100), 100, 1, 1000)
                return self._send(200, {"items": db.query(
                    "SELECT * FROM audit_log ORDER BY id DESC LIMIT ?", (limit,))})

            if seg and seg[0] == "zones":
                return self._zones(method, seg, body, query, user)
            if seg and seg[0] == "records" and len(seg) == 2:
                return self._record_item(method, self._safe_int(seg[1], -1), body, user)
            if seg and seg[0] == "game-servers":
                return self._game_servers(method, seg, body, user)
            if seg and seg[0] == "ddns-hosts":
                return self._ddns_hosts(method, seg, body, user)
            if seg and seg[0] == "users":
                return self._users(method, seg, body, user)
            if seg and seg[0] == "api-keys":
                return self._api_keys(method, seg, body, user)
            if seg and seg[0] == "profiles":
                return self._profiles(method, seg, body, user)
            if seg and seg[0] == "resolver-clients":
                return self._resolver_clients(method, seg, body, user)
            if seg and seg[0] == "blocklist":
                return self._blocklist(method, seg, body, user)
            if seg and seg[0] == "subscribers":
                return self._subscribers(method, seg, body, user)
            if seg and seg[0] == "smart":
                return self._smart(method, seg, body, user)
            if seg and seg[0] == "rewrites":
                return self._rewrites(method, seg, body, user)
            if seg and seg[0] == "clients":
                return self._clients(method, seg, body, user)
            if path == "/settings" and method == "GET":
                return self._send(200, self._settings_view())
            if path == "/settings" and method == "PUT":
                require_role(user, "admin")
                return self._settings_update(body, user)
            if path == "/settings/alert-test" and method == "POST":
                require_role(user, "admin")
                return self._alert_test(body, user)
            if path == "/tools/lookup" and method == "POST":
                return self._lookup(body)
            if path == "/backup/export" and method == "GET":
                require_role(user, "admin")
                db.audit(user, "backup.export", "", self.client_ip)
                return self._send(200, db.export_backup(), headers={
                    "Content-Disposition": 'attachment; filename="giksdns-backup.json"'})
            if path == "/backup/restore" and method == "POST":
                require_role(user, "admin")
                try:
                    db.import_backup(body.get("backup") or body)
                except ValueError as err:
                    raise ApiError(422, "backup", str(err))
                app.engine.resolver.invalidate_custom()
                app.engine.resolver.invalidate_rewrites()
                app.engine.resolver.invalidate_policies()
                app.engine.resolver.smart.invalidate_quota()
                app.engine.resolver.smart.invalidate_custom()
                db.audit(user, "backup.restore", "", self.client_ip)
                return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        # -- auth -------------------------------------------------------------
        def _login(self):
            body = self._body_json()
            username = (body.get("username") or "").strip()
            password = body.get("password") or ""
            key = (self.client_ip, username)
            now = time.time()
            failures = [t for t in app.login_failures.get(key, []) if now - t < 300]
            if len(failures) >= 10:
                raise ApiError(429, "rate_limited",
                               "تلاش‌های ناموفق زیاد است؛ چند دقیقه صبر کنید / too many attempts")
            user = app.db.query_one("SELECT * FROM users WHERE username=?", (username,))
            ok = user and auth.verify_password(password, user["password_hash"])
            if ok and user["totp_enabled"]:
                if not body.get("totp"):
                    raise ApiError(401, "totp_required", "کد دومرحله‌ای لازم است")
                ok = auth.verify_totp(user["totp_secret"], body["totp"])
                if not ok:
                    raise ApiError(401, "totp", "کد دومرحله‌ای نادرست است")
            if not ok:
                failures.append(now)
                app.login_failures[key] = failures
                app.db.audit(user, "auth.login_failed", username, self.client_ip)
                raise ApiError(401, "unauthorized", "نام کاربری یا رمز عبور نادرست است")
            app.login_failures.pop(key, None)
            # Rotate: a fresh login invalidates the session it replaced,
            # so an old CSRF token can never outlive its session.
            old_token = self._session_token()
            if old_token:
                app.db.execute("DELETE FROM sessions WHERE token_hash=?",
                               (auth.hash_token(old_token),))
            token = app.create_session(user["id"])
            secure = "; Secure" if self.headers.get("X-Forwarded-Proto") == "https" else ""
            app.db.audit(user, "auth.login", "", self.client_ip)
            self._send(200, {"user": app.public_user(user),
                             "csrf_token": app.csrf_for(token)}, headers={
                "Set-Cookie": [
                    f"giksdns_session={token}; Path=/; HttpOnly; SameSite=Lax;"
                    f" Max-Age={SESSION_TTL}{secure}",
                    self._csrf_cookie_header(token)]})

        # -- live log: queries + SSE stream (v0.3.2) --------------------------
        def _queries(self, query):
            db = app.db
            after_id = query.get("after_id")
            if after_id is not None:
                after_id = self._safe_int(after_id, 0, 0)
                limit = self._safe_int(query.get("limit", 100), 100, 1, 500)
            else:
                limit = self._safe_int(query.get("limit", 100), 100, 1, 1000)
            where, params = [], []
            if after_id is not None:
                where.append("q.id > ?")
                params.append(after_id)
            category = (query.get("category") or "").strip().lower()
            if category:
                if category not in QUERY_CATEGORIES:
                    raise ApiError(422, "validation",
                                   "category must be one of: "
                                   + ", ".join(QUERY_CATEGORIES))
                where.append(f"({_CATEGORY_SQL}) = ?")
                params.append(category)
            if query.get("blocked") in ("1", "true", "yes"):
                where.append("(q.blocked=1 OR q.result IN"
                             " ('BLOCKED','BLOCKED_POLICY'))")
            client_ip = (query.get("client_ip") or "").strip()
            if client_ip:
                where.append("q.client_ip = ?")
                params.append(client_ip)
            search = (query.get("q") or query.get("search") or "").strip()
            if search:
                like = "%" + search.replace("\\", "\\\\") \
                    .replace("%", "\\%").replace("_", "\\_") + "%"
                where.append("(q.qname LIKE ? ESCAPE '\\'"
                             " OR q.client_ip LIKE ? ESCAPE '\\'"
                             " OR s.username LIKE ? ESCAPE '\\'"
                             " OR s.name LIKE ? ESCAPE '\\')")
                params += [like, like, like, like]
            sql = _QUERY_SELECT
            if where:
                sql += " WHERE " + " AND ".join(where)
            # after_id = live-tail mode: ascending so the client can
            # append in order and advance its cursor. Default stays
            # newest-first, as before.
            sql += " ORDER BY q.id " + ("ASC" if after_id is not None
                                         else "DESC") + " LIMIT ?"
            params.append(limit)
            items = [enrich_query(r) for r in db.query(sql, params)]
            last_id = items[-1]["id"] if items else (after_id or 0)
            return self._send(200, {"items": items, "last_id": last_id})

        def _events(self, query):
            """Server-Sent Events live log: new query + SNI rows.

            Auth is the normal session/API-key check done in _api (GET,
            so no CSRF). Resume with ?after_id=<last query id>
            (&after_sni_id=) or the Last-Event-ID header the browser
            sends automatically on reconnect (ids are 'q-<id>'/'s-<id>').
            Without a cursor only NEW rows stream; 'hello' carries the
            current cursors so the page can seed from /queries first.
            """
            db = app.db
            if not app.sse_semaphore.acquire(blocking=False):
                raise ApiError(503, "busy",
                               "too many live-log streams; retry shortly")
            try:
                last_query = db.query_one(
                    "SELECT COALESCE(MAX(id),0) m FROM query_log")["m"]
                last_sni = db.query_one(
                    "SELECT COALESCE(MAX(id),0) m FROM sni_log")["m"]
                cursor_q, cursor_s = last_query, last_sni
                _aq = query.get("after_id") or query.get("last_query_id")
                _as = query.get("after_sni_id") or query.get("last_sni_id")
                if _aq is not None:
                    cursor_q = self._safe_int(_aq, 0, 0)
                if _as is not None:
                    cursor_s = self._safe_int(_as, 0, 0)
                last_event = (self.headers.get("Last-Event-ID") or "").strip()
                if last_event.startswith("q-"):
                    cursor_q = self._safe_int(last_event[2:], cursor_q, 0)
                elif last_event.startswith("s-"):
                    cursor_s = self._safe_int(last_event[2:], cursor_s, 0)
                elif last_event.isdigit() and query.get("after_id") is None:
                    cursor_q = int(last_event)

                self.close_connection = True  # body ends when stream ends
                self.send_response(200)
                self.send_header("Content-Type",
                                 "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("X-Accel-Buffering", "no")
                self.send_header("X-Content-Type-Options", "nosniff")
                self.send_header("Connection", "keep-alive")
                self.end_headers()
                if self.command == "HEAD":
                    return
                try:
                    self.connection.settimeout(60)
                except OSError:
                    pass
                token = self._session_token()
                last_heartbeat = last_auth_check = time.time()

                def emit(event, data, event_id=None):
                    lines = []
                    if event_id is not None:
                        lines.append(f"id: {event_id}")
                    if event:
                        lines.append(f"event: {event}")
                    lines.append("data: " + json.dumps(
                        data, ensure_ascii=False))
                    self.wfile.write(("\n".join(lines) + "\n\n").encode())
                    self.wfile.flush()

                emit("hello", {"server_time": time.time(),
                               "last_query_id": last_query,
                               "last_sni_id": last_sni})
                while True:
                    sent = False
                    rows = db.query(
                        _QUERY_SELECT + " WHERE q.id > ?"
                        " ORDER BY q.id ASC LIMIT 200", (cursor_q,))
                    for row in rows:
                        cursor_q = row["id"]
                        emit("query", enrich_query(row), f"q-{row['id']}")
                        sent = True
                    rows = db.query(
                        _SNI_SELECT + " WHERE n.id > ?"
                        " ORDER BY n.id ASC LIMIT 200", (cursor_s,))
                    for row in rows:
                        cursor_s = row["id"]
                        emit("sni", enrich_sni(row), f"s-{row['id']}")
                        sent = True
                    now = time.time()
                    if now - last_heartbeat >= 15:
                        self.wfile.write(b": heartbeat\n\n")
                        self.wfile.flush()
                        last_heartbeat = now
                        sent = True
                    # A logged-out / expired session ends the stream
                    # (API-key streams have no session token to check).
                    if token and now - last_auth_check >= 60:
                        last_auth_check = now
                        if not app.user_from_session(token):
                            break
                    if not sent:
                        time.sleep(0.7)
            except (BrokenPipeError, ConnectionResetError, TimeoutError,
                    OSError):
                pass  # client went away; nothing to clean up but the cap
            finally:
                app.sse_semaphore.release()
                self.close_connection = True

        # -- dashboard ----------------------------------------------------------
        def _dashboard(self):
            db = app.db
            day_ago = time.time() - 86400
            totals = {
                "zones": db.query_one("SELECT COUNT(*) c FROM zones")["c"],
                "records": db.query_one("SELECT COUNT(*) c FROM records")["c"],
                "queries_today": db.query_one(
                    "SELECT COUNT(*) c FROM query_log WHERE ts>?", (day_ago,))["c"],
                "blocked_today": db.query_one(
                    "SELECT COUNT(*) c FROM query_log WHERE ts>? AND blocked=1",
                    (day_ago,))["c"],
                "cache_hit_rate": app.engine.resolver.cache.hit_rate(),
                "game_servers": db.query_one("SELECT COUNT(*) c FROM game_servers")["c"],
                "users": db.query_one("SELECT COUNT(*) c FROM users")["c"],
            }
            rows = db.query(
                "SELECT CAST((? - ts)/3600 AS INTEGER) AS hours_ago, COUNT(*) c,"
                " SUM(blocked) b FROM query_log WHERE ts>? GROUP BY hours_ago",
                (time.time(), day_ago))
            by_hour = {23 - r["hours_ago"]: r for r in rows if 0 <= r["hours_ago"] < 24}
            queries_24h = [{
                "hour": h,
                "count": by_hour[h]["c"] if h in by_hour else 0,
                "blocked": (by_hour[h]["b"] or 0) if h in by_hour else 0,
            } for h in range(24)]
            return {
                "totals": totals,
                "queries_24h": queries_24h,
                "top_domains": db.query(
                    "SELECT qname, COUNT(*) count FROM query_log WHERE ts>?"
                    " GROUP BY qname ORDER BY count DESC LIMIT 10", (day_ago,)),
                "top_clients": db.query(
                    "SELECT client_ip, COUNT(*) count FROM query_log WHERE ts>?"
                    " GROUP BY client_ip ORDER BY count DESC LIMIT 10", (day_ago,)),
                "recent_queries": [enrich_query(r) for r in db.query(
                    _QUERY_SELECT + " ORDER BY q.id DESC LIMIT 20")],
                "top_traffic_users":
                    app.engine.resolver.smart.top_traffic_users(30),
                "health": {"dns_udp": True, "dns_tcp": True, "panel": True, "db": True},
                "system": dict(self._system_info(),
                               uptime_seconds=int(time.time() - app.started_at)),
                "analytics": self._analytics(24),
            }

        # -- zones & records ----------------------------------------------------
        def _zones(self, method, seg, body, query, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                items = db.query(
                    "SELECT z.*, (SELECT COUNT(*) FROM records r WHERE r.zone_id=z.id)"
                    " AS record_count FROM zones z ORDER BY z.name")
                return self._send(200, {"items": items})
            if len(seg) == 1 and method == "POST":
                require_role(user, "admin", "operator")
                name = validate_domain(body.get("name"))
                if db.query_one("SELECT id FROM zones WHERE name=?", (name,)):
                    raise ApiError(409, "exists", "این دامنه قبلاً وجود دارد / zone exists")
                zone_id = db.execute("INSERT INTO zones(name,created_at) VALUES(?,?)",
                                     (name, time.time()))
                db.audit(user, "zone.create", name, self.client_ip)
                return self._send(201, {"id": zone_id, "name": name})
            if len(seg) == 2 and seg[1] == "import" and method == "POST":
                require_role(user, "admin", "operator")
                return self._zone_import(body, user)
            zone = db.query_one("SELECT * FROM zones WHERE id=?", (int(seg[1]),)) \
                if len(seg) >= 2 and seg[1].isdigit() else None
            if not zone:
                raise ApiError(404, "not_found", "zone not found")
            if len(seg) == 2 and method == "GET":
                zone["records"] = db.query(
                    "SELECT * FROM records WHERE zone_id=? ORDER BY name,type", (zone["id"],))
                return self._send(200, zone)
            if len(seg) == 2 and method == "PUT":
                require_role(user, "admin", "operator")
                name = validate_domain(body.get("name") or zone["name"])
                db.execute("UPDATE zones SET name=? WHERE id=?", (name, zone["id"]))
                db.audit(user, "zone.update", name, self.client_ip)
                return self._send(200, {"id": zone["id"], "name": name})
            if len(seg) == 2 and method == "DELETE":
                require_role(user, "admin", "operator")
                db.execute("DELETE FROM zones WHERE id=?", (zone["id"],))
                db.audit(user, "zone.delete", zone["name"], self.client_ip)
                return self._send(200, {"ok": True})
            if len(seg) == 3 and seg[2] == "records" and method == "GET":
                return self._send(200, {"items": db.query(
                    "SELECT * FROM records WHERE zone_id=? ORDER BY name,type", (zone["id"],))})
            if len(seg) == 3 and seg[2] == "records" and method == "POST":
                require_role(user, "admin", "operator")
                record = self._insert_record(zone, body)
                db.audit(user, "record.create",
                         f"{record['name']}.{zone['name']} {record['type']} {record['content']}",
                         self.client_ip)
                return self._send(201, record)
            if len(seg) == 4 and seg[2] == "records" and seg[3].isdigit():
                return self._record_item(method, int(seg[3]), body, user)
            if len(seg) == 3 and seg[2] == "export" and method == "GET":
                return self._zone_export(zone, query.get("format", "json"))
            if len(seg) == 3 and seg[2] == "import" and method == "POST":
                require_role(user, "admin", "operator")
                created = 0
                for item in body.get("records") or []:
                    self._insert_record(zone, item)
                    created += 1
                db.audit(user, "zone.import", f"{zone['name']} +{created}", self.client_ip)
                return self._send(200, {"ok": True, "created": created})
            if len(seg) == 3 and seg[2] == "templates" and method == "POST":
                require_role(user, "admin", "operator")
                return self._apply_template(zone, body, user)
            raise ApiError(404, "not_found", "endpoint not found")

        def _insert_record(self, zone, data):
            db = app.db
            record = validate_record(data)
            # CNAME conflicts: a name with CNAME can hold nothing else, and vice versa.
            others = db.query(
                "SELECT type FROM records WHERE zone_id=? AND name=?",
                (zone["id"], record["name"]))
            types = {r["type"] for r in others}
            if record["type"] == "CNAME" and types - {"CNAME"}:
                raise ApiError(409, "cname_conflict",
                               "برای این نام رکورد دیگری وجود دارد؛ CNAME ممکن نیست")
            if record["type"] != "CNAME" and "CNAME" in types:
                raise ApiError(409, "cname_conflict",
                               "این نام CNAME دارد و رکورد دیگری نمی‌پذیرد")
            try:
                record_id = db.execute(
                    "INSERT INTO records(zone_id,name,type,content,ttl,priority,port,weight,created_at)"
                    " VALUES(?,?,?,?,?,?,?,?,?)",
                    (zone["id"], record["name"], record["type"], record["content"],
                     record["ttl"], record["priority"], record["port"], record["weight"],
                     time.time()))
            except Exception:
                raise ApiError(409, "exists", "این رکورد قبلاً وجود دارد / record exists")
            return db.query_one("SELECT * FROM records WHERE id=?", (record_id,))

        def _record_item(self, method, record_id, body, user):
            db = app.db
            record = db.query_one("SELECT * FROM records WHERE id=?", (record_id,))
            if not record:
                raise ApiError(404, "not_found", "record not found")
            if method == "GET":
                return self._send(200, record)
            require_role(user, "admin", "operator")
            if method == "DELETE":
                db.execute("DELETE FROM records WHERE id=?", (record_id,))
                db.audit(user, "record.delete",
                         f"{record['name']} {record['type']} {record['content']}",
                         self.client_ip)
                return self._send(200, {"ok": True})
            if method == "PUT":
                merged = dict(record)
                merged.update({k: v for k, v in body.items() if v is not None})
                cleaned = validate_record(merged)
                db.execute(
                    "UPDATE records SET name=?,type=?,content=?,ttl=?,priority=?,port=?,weight=?"
                    " WHERE id=?",
                    (cleaned["name"], cleaned["type"], cleaned["content"], cleaned["ttl"],
                     cleaned["priority"], cleaned["port"], cleaned["weight"], record_id))
                db.audit(user, "record.update",
                         f"{cleaned['name']} {cleaned['type']} {cleaned['content']}",
                         self.client_ip)
                return self._send(200, db.query_one(
                    "SELECT * FROM records WHERE id=?", (record_id,)))
            raise ApiError(404, "not_found", "endpoint not found")

        def _zone_export(self, zone, fmt):
            records = app.db.query(
                "SELECT * FROM records WHERE zone_id=? ORDER BY name,type", (zone["id"],))
            if fmt == "bind":
                lines = [f"$ORIGIN {zone['name']}.", "$TTL 3600",
                         f"@ IN SOA ns1.{zone['name']}. hostmaster.{zone['name']}. "
                         f"( {2026010100 + zone['id']} 7200 3600 1209600 3600 )",
                         f"@ IN NS ns1.{zone['name']}."]
                for r in records:
                    extra = ""
                    if r["type"] == "MX":
                        extra = f"{r['priority']} "
                    elif r["type"] == "SRV":
                        extra = f"{r['priority']} {r['weight']} {r['port']} "
                    content = r["content"]
                    if r["type"] in ("CNAME", "NS", "MX", "SRV", "PTR"):
                        content = content.rstrip(".") + "."
                    if r["type"] == "TXT":
                        content = f'"{content}"'
                    lines.append(f"{r['name']} {r['ttl']} IN {r['type']} {extra}{content}")
                return self._send(200, "\n".join(lines) + "\n", "text/plain; charset=utf-8",
                                  {"Content-Disposition":
                                   f'attachment; filename="{zone["name"]}.zone"'})
            payload = {"name": zone["name"], "records": [
                {k: r[k] for k in ("name", "type", "content", "ttl", "priority", "port", "weight")}
                for r in records]}
            return self._send(200, payload, headers={
                "Content-Disposition": f'attachment; filename="{zone["name"]}.json"'})

        def _zone_import(self, body, user):
            name = validate_domain(body.get("name"))
            db = app.db
            zone = db.query_one("SELECT * FROM zones WHERE name=?", (name,))
            if not zone:
                zone_id = db.execute("INSERT INTO zones(name,created_at) VALUES(?,?)",
                                     (name, time.time()))
                zone = {"id": zone_id, "name": name}
            created = 0
            for item in body.get("records") or []:
                try:
                    self._insert_record(zone, item)
                    created += 1
                except ApiError:
                    continue
            db.audit(user, "zone.import", f"{name} +{created}", self.client_ip)
            return self._send(200, {"ok": True, "zone": zone, "created": created})

        def _apply_template(self, zone, body, user):
            template = body.get("template")
            ip = body.get("ip") or ""
            hostname = validate_record_name(body.get("hostname") or "@")
            port = body.get("port") or 25565
            records = []
            if template == "website":
                records = [
                    {"name": "@", "type": "A", "content": validate_ip(ip), "ttl": 3600},
                    {"name": "www", "type": "CNAME", "content": zone["name"], "ttl": 3600},
                ]
            elif template == "email":
                mail_host = validate_hostname(body.get("mail_host") or f"mail.{zone['name']}")
                records = [
                    {"name": "@", "type": "MX", "content": mail_host, "priority": 10, "ttl": 3600},
                    {"name": "@", "type": "TXT", "ttl": 3600,
                     "content": "v=spf1 mx -all"},
                    {"name": "_dmarc", "type": "TXT", "ttl": 3600,
                     "content": f"v=DMARC1; p=quarantine; rua=mailto:postmaster@{zone['name']}"},
                ]
                if ip:
                    rel = mail_host[: -(len(zone["name"]) + 1)] \
                        if mail_host.endswith("." + zone["name"]) else "mail"
                    records.append({"name": rel, "type": "A",
                                    "content": validate_ip(ip), "ttl": 3600})
            elif template in ("minecraft", "game"):
                target = zone["name"] if hostname == "@" else f"{hostname}.{zone['name']}"
                records = [{"name": hostname, "type": "A",
                            "content": validate_ip(ip), "ttl": 300}]
                if template == "minecraft":
                    srv_name = "_minecraft._tcp" if hostname == "@" \
                        else f"_minecraft._tcp.{hostname}"
                    records.append({"name": srv_name, "type": "SRV", "content": target,
                                    "priority": 0, "weight": 5, "port": int(port), "ttl": 300})
            else:
                raise ApiError(422, "template", "قالب ناشناخته / unknown template")
            created = []
            for item in records:
                try:
                    created.append(self._insert_record(zone, item))
                except ApiError:
                    pass  # already exists: template is idempotent
            app.db.audit(user, "zone.template", f"{zone['name']} {template}", self.client_ip)
            return self._send(200, {"ok": True, "created": created})

        # -- game servers ---------------------------------------------------------
        def _game_servers(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": db.query(
                    "SELECT g.*, z.name AS zone_name FROM game_servers g"
                    " LEFT JOIN zones z ON z.id=g.zone_id ORDER BY g.name")})
            if len(seg) == 1 and method == "POST":
                require_role(user, "admin", "operator")
                server = self._save_game_server(None, body)
                db.audit(user, "game.create", server["name"], self.client_ip)
                return self._send(201, server)
            if len(seg) >= 2 and seg[1].isdigit():
                server = db.query_one("SELECT * FROM game_servers WHERE id=?", (int(seg[1]),))
                if not server:
                    raise ApiError(404, "not_found", "game server not found")
                if len(seg) == 3 and seg[2] == "check" and method == "POST":
                    require_role(user, "admin", "operator")
                    return self._send(200, health.check_server(db, server))
                if len(seg) == 2 and method == "PUT":
                    require_role(user, "admin", "operator")
                    merged = dict(server)
                    merged.update(body)
                    return self._send(200, self._save_game_server(server["id"], merged))
                if len(seg) == 2 and method == "DELETE":
                    require_role(user, "admin", "operator")
                    db.execute("DELETE FROM game_servers WHERE id=?", (server["id"],))
                    db.audit(user, "game.delete", server["name"], self.client_ip)
                    return self._send(200, {"ok": True})
                if len(seg) == 2 and method == "GET":
                    server["history"] = db.query(
                        "SELECT * FROM health_history WHERE game_id=?"
                        " ORDER BY id DESC LIMIT 50", (server["id"],))
                    return self._send(200, server)
            raise ApiError(404, "not_found", "endpoint not found")

        def _save_game_server(self, server_id, body):
            db = app.db
            name = (body.get("name") or "").strip()
            if not name:
                raise ValidationError("name is required")
            game_type = body.get("game_type") or "generic"
            if game_type not in ("minecraft", "fivem", "generic"):
                raise ValidationError("game_type must be minecraft, fivem or generic")
            ip = validate_ip(body.get("ip"))
            backup_ip = validate_ip(body["backup_ip"]) if body.get("backup_ip") else None
            try:
                port = int(body.get("port")
                           or (25565 if game_type == "minecraft" else 30120))
            except (TypeError, ValueError):
                raise ValidationError("port must be a number")
            if not 1 <= port <= 65535:
                raise ValidationError("port out of range")
            zone_id = body.get("zone_id") or None
            hostname = validate_record_name(body["hostname"]) if body.get("hostname") else None
            auto_revert = 1 if body.get("auto_revert", True) else 0
            if server_id is None:
                server_id = db.execute(
                    "INSERT INTO game_servers(name,game_type,zone_id,hostname,ip,port,"
                    "backup_ip,auto_revert,current_ip,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
                    (name, game_type, zone_id, hostname, ip, port, backup_ip,
                     auto_revert, ip, time.time()))
            else:
                db.execute(
                    "UPDATE game_servers SET name=?,game_type=?,zone_id=?,hostname=?,ip=?,"
                    "port=?,backup_ip=?,auto_revert=? WHERE id=?",
                    (name, game_type, zone_id, hostname, ip, port, backup_ip,
                     auto_revert, server_id))
            server = db.query_one("SELECT * FROM game_servers WHERE id=?", (server_id,))
            health.sync_game_dns(db, server)
            return server

        # -- DDNS -----------------------------------------------------------------
        def _ddns_hosts(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": db.query(
                    "SELECT d.id,d.zone_id,d.hostname,d.current_ip,d.created_at,d.updated_at,"
                    " z.name AS zone_name FROM ddns_hosts d JOIN zones z ON z.id=d.zone_id")})
            if len(seg) == 1 and method == "POST":
                require_role(user, "admin", "operator")
                zone = db.query_one("SELECT * FROM zones WHERE id=?", (body.get("zone_id"),))
                if not zone:
                    raise ApiError(404, "not_found", "zone not found")
                hostname = validate_record_name(body.get("hostname"))
                token = auth.new_token(24)
                try:
                    host_id = db.execute(
                        "INSERT INTO ddns_hosts(zone_id,hostname,token_hash,created_at)"
                        " VALUES(?,?,?,?)",
                        (zone["id"], hostname, auth.hash_token(token), time.time()))
                except Exception:
                    raise ApiError(409, "exists", "این هاست DDNS وجود دارد")
                fqdn = zone["name"] if hostname == "@" else f"{hostname}.{zone['name']}"
                db.audit(user, "ddns.create", fqdn, self.client_ip)
                return self._send(201, {
                    "id": host_id, "hostname": hostname, "zone_name": zone["name"],
                    "fqdn": fqdn, "token": token,
                    "update_url": f"/ddns/update?host={fqdn}&token={token}"})
            if len(seg) == 2 and seg[1].isdigit() and method == "DELETE":
                require_role(user, "admin", "operator")
                db.execute("DELETE FROM ddns_hosts WHERE id=?", (int(seg[1]),))
                db.audit(user, "ddns.delete", seg[1], self.client_ip)
                return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        def _ddns_update(self, query):
            host = (query.get("host") or "").rstrip(".").lower()
            token = query.get("token") or ""
            ip = query.get("ip") or self.client_ip
            try:
                ip = validate_ip(ip)
            except ValidationError:
                return self._send(422, "badip", "text/plain")
            db = app.db
            row = None
            for candidate in db.query(
                    "SELECT d.*, z.name AS zone_name FROM ddns_hosts d"
                    " JOIN zones z ON z.id=d.zone_id"):
                fqdn = candidate["zone_name"] if candidate["hostname"] == "@" \
                    else f"{candidate['hostname']}.{candidate['zone_name']}"
                if fqdn == host:
                    row = candidate
                    break
            if not row or not hmac.compare_digest(auth.hash_token(token), row["token_hash"]):
                return self._send(401, "badauth", "text/plain")
            if row["current_ip"] == ip:
                return self._send(200, f"nochg {ip}", "text/plain")
            rtype = "AAAA" if ":" in ip else "A"
            existing = db.query_one(
                "SELECT id FROM records WHERE zone_id=? AND name=? AND type=?",
                (row["zone_id"], row["hostname"], rtype))
            if existing:
                db.execute("UPDATE records SET content=? WHERE id=?", (ip, existing["id"]))
            else:
                db.execute(
                    "INSERT INTO records(zone_id,name,type,content,ttl,created_at)"
                    " VALUES(?,?,?,?,60,?)",
                    (row["zone_id"], row["hostname"], rtype, ip, time.time()))
            db.execute("UPDATE ddns_hosts SET current_ip=?, updated_at=? WHERE id=?",
                       (ip, time.time(), row["id"]))
            db.audit(None, "ddns.update", f"{host} -> {ip}", self.client_ip)
            return self._send(200, f"good {ip}", "text/plain")

        # -- users / keys -----------------------------------------------------------
        def _users(self, method, seg, body, user):
            db = app.db
            require_role(user, "admin")
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": [app.public_user(u) for u in
                                                  db.query("SELECT * FROM users ORDER BY username")]})
            if len(seg) == 1 and method == "POST":
                username = validate_username(body.get("username"))
                password = validate_password(body.get("password"))
                role = body.get("role") or "viewer"
                if role not in ROLES:
                    raise ValidationError("invalid role")
                if db.query_one("SELECT id FROM users WHERE username=?", (username,)):
                    raise ApiError(409, "exists", "نام کاربری وجود دارد")
                user_id = db.execute(
                    "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
                    (username, auth.hash_password(password), role, time.time()))
                db.audit(user, "user.create", f"{username} ({role})", self.client_ip)
                return self._send(201, {"id": user_id, "username": username, "role": role})
            if len(seg) == 2 and seg[1].isdigit():
                target = db.query_one("SELECT * FROM users WHERE id=?", (int(seg[1]),))
                if not target:
                    raise ApiError(404, "not_found", "user not found")
                if method == "PUT":
                    role = body.get("role") or target["role"]
                    if role not in ROLES:
                        raise ValidationError("invalid role")
                    if target["id"] == user["id"] and role != "admin":
                        raise ApiError(422, "role", "نمی‌توانید دسترسی خودتان را کم کنید")
                    db.execute("UPDATE users SET role=? WHERE id=?", (role, target["id"]))
                    if body.get("password"):
                        db.execute("UPDATE users SET password_hash=? WHERE id=?",
                                   (auth.hash_password(validate_password(body["password"])),
                                    target["id"]))
                    db.audit(user, "user.update", target["username"], self.client_ip)
                    return self._send(200, {"ok": True})
                if method == "DELETE":
                    if target["id"] == user["id"]:
                        raise ApiError(422, "self", "نمی‌توانید خودتان را حذف کنید")
                    db.execute("DELETE FROM users WHERE id=?", (target["id"],))
                    db.audit(user, "user.delete", target["username"], self.client_ip)
                    return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        def _api_keys(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": db.query(
                    "SELECT id,name,prefix,created_at,last_used_at FROM api_keys"
                    " WHERE user_id=? ORDER BY id DESC", (user["id"],))})
            if len(seg) == 1 and method == "POST":
                require_role(user, "admin", "operator")
                name = (body.get("name") or "key").strip()[:64]
                key = "gkd_" + auth.new_token(24)
                key_id = db.execute(
                    "INSERT INTO api_keys(user_id,name,key_hash,prefix,created_at)"
                    " VALUES(?,?,?,?,?)",
                    (user["id"], name, auth.hash_token(key), key[:12], time.time()))
                db.audit(user, "apikey.create", name, self.client_ip)
                return self._send(201, {"id": key_id, "name": name, "key": key})
            if len(seg) == 2 and seg[1].isdigit() and method == "DELETE":
                db.execute("DELETE FROM api_keys WHERE id=? AND user_id=?",
                           (int(seg[1]), user["id"]))
                db.audit(user, "apikey.delete", seg[1], self.client_ip)
                return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        # -- resolver settings ------------------------------------------------------
        def _settings_view(self):
            s = app.db.all_settings()

            def num(key, default):
                try:
                    return float(s.get(key) or default)
                except ValueError:
                    return float(default)

            # Unknown/legacy keys are preserved verbatim so a settings
            # round-trip never wipes them; known keys are typed below.
            # The CSRF/session secret must never leave the server: it was
            # previously included here for every authenticated role.
            view = {k: v for k, v in s.items() if k != "server_secret"}
            view.update({
                "upstreams": s.get("upstreams", ""),
                "allowed_cidrs": s.get("allowed_cidrs", ""),
                "public_resolver": app.engine.resolver.public_resolver(),
                "blocklist_enabled": s.get("blocklist_enabled") == "1",
                "block_response": s.get("block_response", "nxdomain"),
                "log_retention": int(num("log_retention", 20000)),
                "log_retention_days": int(num("log_retention_days", 30)),
                "alert_webhook_url": s.get("alert_webhook_url", ""),
                "doh_public": s.get("doh_public", "1") == "1",
                "dot_enabled": s.get("dot_enabled", "1") == "1",
                "rate_limit_qps": num("rate_limit_qps", 50),
                "rate_limit_burst": num("rate_limit_burst", 100),
                "cache_size": int(num("cache_size", 5000)),
                "cache_max_entries": int(num("cache_max_entries",
                                             num("cache_size", 5000))),
                "cache_enabled": s.get("cache_enabled", "1") == "1",
                "cache_min_ttl": int(num("cache_min_ttl", 0)),
                "cache_max_ttl": int(num("cache_max_ttl", 3600)),
                "blocklist_urls": s.get("blocklist_urls", ""),
                "blocklist_refresh_hours": num("blocklist_refresh_hours", 24),
                "access_mode": app.engine.resolver.smart.access_mode(),
                "smartdns_enabled": app.engine.resolver.smart.smartdns_enabled(),
                "sni_proxy_enabled": app.engine.resolver.smart.sni_proxy_enabled(),
                "downloads_via_proxy": app.engine.resolver.smart.downloads_via_proxy(),
                "smart_categories": {
                    key: app.engine.resolver.smart.category_enabled(key)
                    for key in CATEGORY_KEYS},
            })
            for key in CATEGORY_KEYS:
                view[f"smart_cat_{key}"] = view["smart_categories"][key]
            return view

        @staticmethod
        def _as_list(value):
            if isinstance(value, list):
                return [str(v).strip() for v in value if str(v).strip()]
            return [v.strip() for v in str(value or "").replace("\n", ",").split(",")
                    if v.strip()]

        def _settings_update(self, body, user):
            db = app.db
            # Only known keys are written; unknown keys already in the DB
            # are preserved untouched. Null = blank field -> keep/default.
            if body.get("upstreams") is not None:
                ups = self._as_list(body["upstreams"])
                for up in ups:
                    validate_ip(up)
                if ups:
                    db.set_setting("upstreams", ",".join(ups))
            if body.get("allowed_cidrs") is not None:
                cidrs = [validate_cidr(c) for c in self._as_list(body["allowed_cidrs"])]
                if cidrs:
                    db.set_setting("allowed_cidrs", ",".join(cidrs))
            if body.get("public_resolver") is not None:
                if body["public_resolver"]:
                    db.set_setting("allowed_cidrs", "0.0.0.0/0,::/0")
                elif app.engine.resolver.public_resolver():
                    # Turning public off without a private list supplied:
                    # fall back to localhost + private networks.
                    supplied = self._as_list(body.get("allowed_cidrs") or "")
                    if not supplied or any(c in ("0.0.0.0/0", "::/0")
                                           for c in supplied):
                        db.set_setting(
                            "allowed_cidrs",
                            "127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,"
                            "192.168.0.0/16,::1/128")
            for key in ("blocklist_enabled", "doh_public", "dot_enabled",
                        "cache_enabled"):
                if body.get(key) is not None:
                    db.set_setting(key, "1" if body[key] else "0")
            if body.get("block_response") is not None:
                if body["block_response"] not in ("nxdomain", "zero"):
                    raise ValidationError("block_response must be nxdomain or zero")
                db.set_setting("block_response", body["block_response"])
            if body.get("log_retention") is not None:
                db.set_setting("log_retention",
                               str(self._safe_int(body["log_retention"], 20000, 0, 1000000)))
            if body.get("log_retention_days") is not None:
                try:
                    days_value = float(body["log_retention_days"])
                    if not math.isfinite(days_value):
                        raise ValueError("not finite")
                    days = int(days_value)
                except (TypeError, ValueError):
                    raise ValidationError("log_retention_days must be a number")
                if not 0 <= days <= 3650:
                    raise ValidationError(
                        "log_retention_days must be between 0 and 3650")
                db.set_setting("log_retention_days", str(days))
            if body.get("alert_webhook_url") is not None:
                try:
                    url = alerts.validate_webhook_url(
                        str(body["alert_webhook_url"]))
                except ValueError as err:
                    raise ValidationError(str(err))
                db.set_setting("alert_webhook_url", url)
            numeric = {}
            for key, lo, hi in (("rate_limit_qps", 0, 100000),
                                ("rate_limit_burst", 1, 1000000),
                                ("cache_size", 100, 1000000),
                                ("cache_max_entries", 100, 1000000),
                                ("cache_min_ttl", 0, 86400),
                                ("cache_max_ttl", 0, 604800),
                                ("blocklist_refresh_hours", 0, 8760)):
                if body.get(key) is not None:
                    try:
                        value = float(body[key])
                        if not math.isfinite(value):
                            raise ValueError("not finite")
                        numeric[key] = str(max(lo, min(value, hi)))
                    except (TypeError, ValueError):
                        raise ValidationError(f"{key} must be a number")
            for key, value in numeric.items():
                db.set_setting(key, value)
            # cache_size and cache_max_entries are aliases; keep both in sync.
            if body.get("cache_max_entries") is not None:
                db.set_setting("cache_size",
                               db.get_setting("cache_max_entries"))
            elif body.get("cache_size") is not None:
                db.set_setting("cache_max_entries", db.get_setting("cache_size"))
            if body.get("blocklist_urls") is not None:
                urls = self._as_list(body["blocklist_urls"])
                for url in urls:
                    if not url.startswith(("http://", "https://")):
                        raise ValidationError("blocklist_urls must be http(s) URLs")
                db.set_setting("blocklist_urls", ",".join(urls))
            if body.get("access_mode") is not None:
                if body["access_mode"] not in ("public", "whitelist"):
                    raise ValidationError("access_mode must be public or whitelist")
                db.set_setting("access_mode", body["access_mode"])
            for key in ("smartdns_enabled", "sni_proxy_enabled",
                        "downloads_via_proxy"):
                if body.get(key) is not None:
                    db.set_setting(key, "1" if body[key] else "0")
            categories = body.get("smart_categories") or body.get("categories")
            if isinstance(categories, dict):
                for key, value in categories.items():
                    if key not in CATEGORY_KEYS:
                        raise ValidationError(f"unknown smart category: {key}")
                    db.set_setting(f"smart_cat_{key}", "1" if value else "0")
            for key in CATEGORY_KEYS:
                if body.get(f"smart_cat_{key}") is not None:
                    db.set_setting(f"smart_cat_{key}",
                                   "1" if body[f"smart_cat_{key}"] else "0")
            db.audit(user, "settings.update", "", self.client_ip)
            return self._send(200, self._settings_view())

        def _profiles(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": db.query("SELECT * FROM profiles ORDER BY name")})
            require_role(user, "admin")
            if len(seg) == 1 and method == "POST":
                name = (body.get("name") or "").strip()
                if not name:
                    raise ValidationError("name is required")
                ups = self._as_list(body.get("upstreams"))
                for up in ups:
                    validate_ip(up)
                try:
                    pid = db.execute(
                        "INSERT INTO profiles(name,upstreams,block_ads,block_malware)"
                        " VALUES(?,?,?,?)",
                        (name, ",".join(ups), 1 if body.get("block_ads") else 0,
                         1 if body.get("block_malware", True) else 0))
                except Exception:
                    raise ApiError(409, "exists", "پروفایل وجود دارد")
                return self._send(201, db.query_one("SELECT * FROM profiles WHERE id=?", (pid,)))
            if len(seg) == 2 and seg[1].isdigit():
                pid = int(seg[1])
                if method == "PUT":
                    current = db.query_one("SELECT * FROM profiles WHERE id=?", (pid,))
                    if not current:
                        raise ApiError(404, "not_found", "profile not found")
                    merged = dict(current)
                    merged.update(body)
                    merged["upstreams"] = ",".join(self._as_list(merged["upstreams"]))
                    db.execute(
                        "UPDATE profiles SET name=?,upstreams=?,block_ads=?,block_malware=?"
                        " WHERE id=?",
                        (merged["name"], merged["upstreams"],
                         1 if merged["block_ads"] else 0,
                         1 if merged["block_malware"] else 0, pid))
                    return self._send(200, db.query_one("SELECT * FROM profiles WHERE id=?", (pid,)))
                if method == "DELETE":
                    db.execute("DELETE FROM profiles WHERE id=?", (pid,))
                    return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        def _resolver_clients(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": db.query(
                    "SELECT rc.*, p.name AS profile_name FROM resolver_clients rc"
                    " LEFT JOIN profiles p ON p.id=rc.profile_id")})
            require_role(user, "admin")
            if len(seg) == 1 and method == "POST":
                cidr = validate_cidr(body.get("cidr"))
                try:
                    rid = db.execute(
                        "INSERT INTO resolver_clients(cidr,profile_id,name,enabled,"
                        "rate_limit_qps,note) VALUES(?,?,?,?,?,?)",
                        (cidr, body.get("profile_id"),
                         (body.get("name") or None),
                         0 if body.get("enabled") is False else 1,
                         body.get("rate_limit_qps") or None,
                         body.get("note") or None))
                except Exception:
                    raise ApiError(409, "exists", "این CIDR وجود دارد")
                return self._send(201, db.query_one(
                    "SELECT rc.*, p.name AS profile_name FROM resolver_clients rc"
                    " LEFT JOIN profiles p ON p.id=rc.profile_id WHERE rc.id=?", (rid,)))
            if len(seg) == 2 and seg[1].isdigit() and method == "PUT":
                current = db.query_one(
                    "SELECT * FROM resolver_clients WHERE id=?", (int(seg[1]),))
                if not current:
                    raise ApiError(404, "not_found", "client not found")
                merged = dict(current)
                merged.update(body)
                if "cidr" in body:
                    merged["cidr"] = validate_cidr(body["cidr"])
                db.execute(
                    "UPDATE resolver_clients SET cidr=?,profile_id=?,name=?,"
                    "enabled=?,rate_limit_qps=?,note=? WHERE id=?",
                    (merged["cidr"], merged.get("profile_id"), merged.get("name"),
                     0 if merged.get("enabled") in (False, 0) else 1,
                     merged.get("rate_limit_qps") or None, merged.get("note"),
                     int(seg[1])))
                return self._send(200, db.query_one(
                    "SELECT rc.*, p.name AS profile_name FROM resolver_clients rc"
                    " LEFT JOIN profiles p ON p.id=rc.profile_id WHERE rc.id=?",
                    (int(seg[1]),)))
            if len(seg) == 2 and seg[1].isdigit() and method == "DELETE":
                db.execute("DELETE FROM resolver_clients WHERE id=?", (int(seg[1]),))
                return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        def _blocklist(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                payload = {"items": db.query(
                    "SELECT * FROM blocklist_custom ORDER BY domain")}
                payload.update(app.engine.resolver.blocklist_info())
                return self._send(200, payload)
            if len(seg) == 2 and seg[1] == "refresh" and method == "POST":
                require_role(user, "admin")
                result = app.engine.resolver.refresh_blocklist()
                result["remote_count"] = result["count"]
                db.audit(user, "blocklist.refresh",
                         f"count={result['count']} errors={len(result['errors'])}",
                         self.client_ip)
                return self._send(200, result)
            require_role(user, "admin", "operator")
            if len(seg) == 1 and method == "POST":
                domain = validate_domain(body.get("domain"))
                list_type = body.get("list_type") or "deny"
                if list_type not in ("allow", "deny"):
                    raise ValidationError("list_type must be allow or deny")
                try:
                    bid = db.execute(
                        "INSERT INTO blocklist_custom(domain,list_type) VALUES(?,?)",
                        (domain, list_type))
                except Exception:
                    raise ApiError(409, "exists", "در لیست وجود دارد")
                app.engine.resolver.invalidate_custom()
                return self._send(201, {"id": bid, "domain": domain, "list_type": list_type})
            if len(seg) == 2 and seg[1].isdigit() and method == "DELETE":
                db.execute("DELETE FROM blocklist_custom WHERE id=?", (int(seg[1]),))
                app.engine.resolver.invalidate_custom()
                return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")


        # -- analytics / system / metrics -------------------------------------
        def _analytics(self, hours=24):
            db = app.db
            try:
                hours = max(1, min(int(hours), 24 * 30))
            except (TypeError, ValueError):
                hours = 24
            since = time.time() - hours * 3600
            row = db.query_one(
                "SELECT COUNT(*) queries, COALESCE(SUM(blocked),0) blocked,"
                " COALESCE(SUM(cache_hit),0) cache_hits,"
                " COUNT(DISTINCT client_ip) unique_clients,"
                " COALESCE(AVG(latency_ms),0) avg_latency"
                " FROM query_log WHERE ts>?", (since,))

            def grouped(column):
                return [{"name": r["name"] or "unknown", "count": r["c"]}
                        for r in db.query(
                            f"SELECT {column} AS name, COUNT(*) c FROM query_log"
                            " WHERE ts>? GROUP BY name ORDER BY c DESC LIMIT 20",
                            (since,))]

            latencies = sorted(r["latency_ms"] for r in db.query(
                "SELECT latency_ms FROM query_log WHERE ts>? AND latency_ms IS NOT NULL",
                (since,)))
            p95 = (latencies[min(len(latencies) - 1,
                                 int(0.95 * len(latencies)))]
                   if latencies else 0)
            hour_rows = {int(r["bucket"]): r for r in db.query(
                "SELECT CAST(ts/3600 AS INTEGER)*3600 AS bucket, COUNT(*) c,"
                " COALESCE(SUM(blocked),0) b FROM query_log WHERE ts>?"
                " GROUP BY bucket", (since,))}
            first_bucket = int(since // 3600) * 3600
            hourly = []
            for i in range(hours + 1):
                bucket = first_bucket + i * 3600
                entry = hour_rows.get(bucket)
                hourly.append({"ts": bucket,
                               "count": entry["c"] if entry else 0,
                               "blocked": entry["b"] if entry else 0})
            return {
                "hours": hours,
                "totals": {
                    "queries": row["queries"], "blocked": row["blocked"],
                    "cache_hits": row["cache_hits"],
                    "unique_clients": row["unique_clients"],
                    "avg_latency_ms": round(row["avg_latency"], 2),
                },
                "by_protocol": grouped("COALESCE(protocol,'udp')"),
                "by_result": grouped("result"),
                "by_qtype": grouped("qtype"),
                "top_domains": db.query(
                    "SELECT qname, COUNT(*) count FROM query_log WHERE ts>?"
                    " GROUP BY qname ORDER BY count DESC LIMIT 10", (since,)),
                "top_clients": db.query(
                    "SELECT client_ip, COUNT(*) count FROM query_log WHERE ts>?"
                    " GROUP BY client_ip ORDER BY count DESC LIMIT 10", (since,)),
                "hourly": hourly,
                "latency": {"avg": round(row["avg_latency"], 2),
                            "p95": round(p95, 2)},
                # v0.6.0: routed-traffic leaders (quota usage), 30 days.
                "top_traffic_users":
                    app.engine.resolver.smart.top_traffic_users(30),
            }

        def _system_info(self):
            db = app.db
            resolver = app.engine.resolver
            panel_domain = (os.environ.get("GIKSDNS_PANEL_DOMAIN")
                            or os.environ.get("PANEL_DOMAIN") or "")
            public_ip = (os.environ.get("GIKSDNS_PUBLIC_IP")
                         or db.get_setting("public_ip", "") or None)
            cache = resolver.cache
            return {
                "version": app.version,
                "uptime_s": int(time.time() - app.started_at),
                "public_ip": public_ip,
                "panel_domain": panel_domain or None,
                "doh_url": (f"https://{panel_domain}/dns-query"
                            if panel_domain else None),
                "dot_host": panel_domain or None,
                "dns_port": self._safe_int(os.environ.get("GIKSDNS_DNS_PORT", "53"), 53),
                "dot_enabled": db.get_setting("dot_enabled", "1") == "1",
                "doh_public": db.get_setting("doh_public", "1") == "1",
                "public_resolver": resolver.public_resolver(),
                "cache": {"size": cache.size, "hits": cache.hits,
                          "misses": cache.misses,
                          "hit_rate": cache.hit_rate()},
                "upstreams": resolver.upstream_stats(
                    (db.get_setting("upstreams", "") or "").split(",")),
                "rate_limited": resolver.rate_limited,
                "blocklist": resolver.blocklist_info(),
                "access_mode": resolver.smart.access_mode(),
                "smartdns_enabled": resolver.smart.smartdns_enabled(),
                "sni_proxy_enabled": resolver.smart.sni_proxy_enabled(),
                "downloads_via_proxy": resolver.smart.downloads_via_proxy(),
                "subscribers_count": db.query_one(
                    "SELECT COUNT(*) c FROM subscribers")["c"],
                "registered_ips_count": db.query_one(
                    "SELECT COUNT(*) c FROM subscriber_ips")["c"],
                "portal_url": (f"https://{panel_domain}/portal"
                               if panel_domain else None),
            }

        def _metrics(self):
            self._authenticate(csrf_required=False)
            db = app.db
            resolver = app.engine.resolver
            totals = db.query_one(
                "SELECT COUNT(*) q, COALESCE(SUM(blocked),0) b FROM query_log")
            info = resolver.blocklist_info()
            sni = db.query_one(
                "SELECT COUNT(*) c,"
                " COALESCE(SUM(bytes_up+bytes_down),0) b FROM sni_log")
            smart = resolver.smart
            quota_exceeded = sum(
                1 for r in db.query(
                    "SELECT * FROM subscribers WHERE traffic_limit_gb>0")
                if smart.quota_view(r)["quota_exceeded"])
            lines = [
                "# HELP giksdns_queries_total DNS queries logged",
                "# TYPE giksdns_queries_total counter",
                f"giksdns_queries_total {totals['q']}",
                "# HELP giksdns_blocked_total Blocked queries",
                "# TYPE giksdns_blocked_total counter",
                f"giksdns_blocked_total {totals['b']}",
                "# HELP giksdns_cache_hits_total Resolver cache hits",
                "# TYPE giksdns_cache_hits_total counter",
                f"giksdns_cache_hits_total {resolver.cache.hits}",
                "# HELP giksdns_cache_misses_total Resolver cache misses",
                "# TYPE giksdns_cache_misses_total counter",
                f"giksdns_cache_misses_total {resolver.cache.misses}",
                "# HELP giksdns_cache_entries Resolver cache entries",
                "# TYPE giksdns_cache_entries gauge",
                f"giksdns_cache_entries {resolver.cache.size}",
                "# HELP giksdns_rate_limited_total Rate-limited queries",
                "# TYPE giksdns_rate_limited_total counter",
                f"giksdns_rate_limited_total {resolver.rate_limited}",
                "# HELP giksdns_blocklist_remote_domains Remote blocklist size",
                "# TYPE giksdns_blocklist_remote_domains gauge",
                f"giksdns_blocklist_remote_domains {info['remote_count']}",
                "# HELP giksdns_uptime_seconds Panel uptime",
                "# TYPE giksdns_uptime_seconds gauge",
                f"giksdns_uptime_seconds {int(time.time() - app.started_at)}",
                "# HELP giksdns_sni_relay_connections_total Relayed/refused"
                " SNI connections logged",
                "# TYPE giksdns_sni_relay_connections_total counter",
                f"giksdns_sni_relay_connections_total {sni['c']}",
                "# HELP giksdns_sni_relay_bytes_total Routed SNI bytes"
                " (up+down, all time in log)",
                "# TYPE giksdns_sni_relay_bytes_total counter",
                f"giksdns_sni_relay_bytes_total {sni['b']}",
                "# HELP giksdns_quota_exceeded_subscribers Subscribers"
                " currently over their traffic quota",
                "# TYPE giksdns_quota_exceeded_subscribers gauge",
                f"giksdns_quota_exceeded_subscribers {quota_exceeded}",
                "# HELP giksdns_upstream_latency_ms Upstream EWMA latency",
                "# TYPE giksdns_upstream_latency_ms gauge",
            ]
            for up in resolver.upstream_stats(
                    (db.get_setting("upstreams", "") or "").split(",")):
                if up["latency_ms"] is not None:
                    lines.append(
                        f'giksdns_upstream_latency_ms{{upstream="{up["ip"]}"}}'
                        f' {up["latency_ms"]}')
                lines.append(
                    f'giksdns_upstream_queries_total{{upstream="{up["ip"]}"}}'
                    f' {up["queries"]}')
                lines.append(
                    f'giksdns_upstream_errors_total{{upstream="{up["ip"]}"}}'
                    f' {up["errors"]}')
            return self._send(200, "\n".join(lines) + "\n",
                              "text/plain; version=0.0.4; charset=utf-8")

        # -- subscribers (portal users) --------------------------------------
        @staticmethod
        def _parse_expires(value):
            if value is None or value == "":
                return None
            if isinstance(value, bool):
                raise ValidationError("expires_at must be a timestamp or ISO date")
            if isinstance(value, (int, float)):
                if not math.isfinite(float(value)):
                    raise ValidationError(
                        "expires_at must be a timestamp or ISO date")
                return float(value)
            text = str(value).strip()
            try:
                return float(text)
            except ValueError:
                pass
            from datetime import datetime, timezone
            try:
                parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
            except ValueError:
                raise ValidationError("expires_at must be a timestamp or ISO date")
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            return parsed.timestamp()

        @staticmethod
        def _parse_max_ips(value):
            if isinstance(value, bool):
                raise ValidationError("max_ips must be between 1 and 100")
            try:
                parsed = float(value)
            except (TypeError, ValueError):
                raise ValidationError("max_ips must be between 1 and 100")
            if not math.isfinite(parsed) or parsed != int(parsed) \
                    or not 1 <= int(parsed) <= 100:
                raise ValidationError("max_ips must be between 1 and 100")
            return int(parsed)

        @staticmethod
        def _parse_traffic(body, existing=None):
            """(traffic_limit_gb, traffic_period_days) validated (v0.6.0).

            Absent fields keep the existing row's values (PUT partial
            updates); 0 GB = unlimited.
            """
            existing = existing or {}
            limit = body.get("traffic_limit_gb",
                             existing.get("traffic_limit_gb", 0))
            period = body.get("traffic_period_days",
                              existing.get("traffic_period_days", 30))
            if isinstance(limit, bool) or isinstance(period, bool):
                raise ValidationError(
                    "traffic_limit_gb/traffic_period_days must be numbers")
            try:
                limit = float(limit)
            except (TypeError, ValueError):
                raise ValidationError("traffic_limit_gb must be a number")
            if not math.isfinite(limit) or not 0 <= limit <= 100000:
                raise ValidationError(
                    "traffic_limit_gb must be between 0 and 100000")
            try:
                period_value = float(period)
            except (TypeError, ValueError):
                raise ValidationError(
                    "traffic_period_days must be a number")
            if not math.isfinite(period_value) \
                    or period_value != int(period_value) \
                    or not 1 <= int(period_value) <= 365:
                raise ValidationError(
                    "traffic_period_days must be between 1 and 365")
            return limit, int(period_value)

        def _subscriber_view(self, row):
            db = app.db
            day_ago = time.time() - 86400
            ips = db.query(
                "SELECT * FROM subscriber_ips WHERE subscriber_id=?"
                " ORDER BY created_at", (row["id"],))
            queries = db.query_one(
                "SELECT COUNT(*) c FROM query_log WHERE ts>? AND client_ip IN"
                " (SELECT ip FROM subscriber_ips WHERE subscriber_id=?)",
                (day_ago, row["id"]))["c"]
            sni_bytes = db.query_one(
                "SELECT COALESCE(SUM(bytes_up+bytes_down),0) b FROM sni_log"
                " WHERE ts>? AND client_ip IN"
                " (SELECT ip FROM subscriber_ips WHERE subscriber_id=?)",
                (day_ago, row["id"]))["b"]
            policy_row = db.query_one(
                "SELECT * FROM subscriber_policies WHERE subscriber_id=?",
                (row["id"],))
            quota = app.engine.resolver.smart.quota_view(row)
            return {
                **quota,
                "policy": parse_policy_row(policy_row),
                "id": row["id"], "username": row["username"],
                "name": row.get("name"), "enabled": bool(row.get("enabled", 1)),
                "expires_at": row.get("expires_at"),
                "max_ips": row.get("max_ips") or 3,
                "note": row.get("note"), "created_at": row.get("created_at"),
                "ips": ips, "query_count_24h": queries,
                "queries_24h": queries,
                "sni_bytes_24h": sni_bytes,
                "traffic_bytes_24h": sni_bytes,
                "expires": row.get("expires_at"),
            }

        def _subscribers(self, method, seg, body, user):
            db = app.db
            require_role(user, "admin")
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": [
                    self._subscriber_view(r) for r in db.query(
                        "SELECT * FROM subscribers ORDER BY username")]})
            if len(seg) == 1 and method == "POST":
                username = validate_username(body.get("username"))
                password = validate_password(body.get("password"))
                if db.query_one("SELECT id FROM subscribers WHERE username=?",
                                (username,)):
                    raise ApiError(409, "exists", "نام کاربری مشترک وجود دارد")
                max_ips = self._parse_max_ips(body.get("max_ips") or 3)
                limit_gb, period_days = self._parse_traffic(body)
                sub_id = db.execute(
                    "INSERT INTO subscribers(username,password_hash,name,enabled,"
                    "expires_at,max_ips,note,created_at,traffic_limit_gb,"
                    "traffic_period_days) VALUES(?,?,?,?,?,?,?,?,?,?)",
                    (username, auth.hash_password(password),
                     (body.get("name") or None),
                     0 if body.get("enabled") is False else 1,
                     self._parse_expires(body.get("expires_at", body.get("expires"))),
                     max_ips, (body.get("note") or None), time.time(),
                     limit_gb, period_days))
                app.engine.resolver.smart.invalidate_quota()
                db.audit(user, "subscriber.create", username, self.client_ip)
                return self._send(201, self._subscriber_view(db.query_one(
                    "SELECT * FROM subscribers WHERE id=?", (sub_id,))))
            if len(seg) >= 2 and seg[1].isdigit():
                sub = db.query_one("SELECT * FROM subscribers WHERE id=?",
                                   (int(seg[1]),))
                if not sub:
                    raise ApiError(404, "not_found", "subscriber not found")
                if len(seg) == 2 and method == "GET":
                    return self._send(200, self._subscriber_view(sub))
                if len(seg) == 2 and method == "PUT":
                    username = validate_username(
                        body.get("username") or sub["username"])
                    clash = db.query_one(
                        "SELECT id FROM subscribers WHERE username=? AND id<>?",
                        (username, sub["id"]))
                    if clash:
                        raise ApiError(409, "exists", "نام کاربری مشترک وجود دارد")
                    max_ips = self._parse_max_ips(
                        body.get("max_ips", sub["max_ips"]))
                    expires = (self._parse_expires(
                                   body.get("expires_at", body.get("expires")))
                               if ("expires_at" in body or "expires" in body)
                               else sub["expires_at"])
                    limit_gb, period_days = self._parse_traffic(body, sub)
                    db.execute(
                        "UPDATE subscribers SET username=?,name=?,enabled=?,"
                        "expires_at=?,max_ips=?,note=?,traffic_limit_gb=?,"
                        "traffic_period_days=? WHERE id=?",
                        (username,
                         body.get("name", sub.get("name")),
                         (0 if body.get("enabled") in (False, 0) else 1)
                         if "enabled" in body else sub["enabled"],
                         expires, max_ips,
                         body.get("note", sub.get("note")),
                         limit_gb, period_days, sub["id"]))
                    app.engine.resolver.invalidate_policies()
                    if body.get("password"):
                        db.execute(
                            "UPDATE subscribers SET password_hash=? WHERE id=?",
                            (auth.hash_password(
                                validate_password(body["password"])), sub["id"]))
                    db.audit(user, "subscriber.update", username, self.client_ip)
                    return self._send(200, self._subscriber_view(db.query_one(
                        "SELECT * FROM subscribers WHERE id=?", (sub["id"],))))
                if len(seg) == 2 and method == "DELETE":
                    db.execute("DELETE FROM subscribers WHERE id=?", (sub["id"],))
                    app.engine.resolver.invalidate_policies()
                    db.audit(user, "subscriber.delete", sub["username"],
                             self.client_ip)
                    return self._send(200, {"ok": True})
                if len(seg) == 4 and seg[2] == "traffic" \
                        and seg[3] == "reset" and method == "POST":
                    db.execute(
                        "UPDATE subscribers SET traffic_reset_at=?,"
                        " traffic_alerted_at=0, traffic_warned_at=0"
                        " WHERE id=?", (time.time(), sub["id"]))
                    app.engine.resolver.smart.invalidate_quota()
                    db.audit(user, "subscriber.traffic_reset",
                             sub["username"], self.client_ip)
                    return self._send(200, self._subscriber_view(db.query_one(
                        "SELECT * FROM subscribers WHERE id=?", (sub["id"],))))
                if len(seg) == 3 and seg[2] == "policy" and method == "PUT":
                    return self._subscriber_policy(sub, body, user)
                if len(seg) == 3 and seg[2] == "reset-password" and method == "POST":
                    password = validate_password(body.get("password"))
                    db.execute(
                        "UPDATE subscribers SET password_hash=? WHERE id=?",
                        (auth.hash_password(password), sub["id"]))
                    db.execute("DELETE FROM portal_sessions WHERE subscriber_id=?",
                               (sub["id"],))
                    db.audit(user, "subscriber.reset_password", sub["username"],
                             self.client_ip)
                    return self._send(200, {"ok": True})
                if len(seg) == 3 and seg[2] == "ips" and method == "GET":
                    return self._send(200, {"items": db.query(
                        "SELECT * FROM subscriber_ips WHERE subscriber_id=?"
                        " ORDER BY created_at", (sub["id"],))})
                if len(seg) == 4 and seg[2] == "ips" and seg[3].isdigit() \
                        and method == "DELETE":
                    db.execute(
                        "DELETE FROM subscriber_ips WHERE id=? AND subscriber_id=?",
                        (int(seg[3]), sub["id"]))
                    app.engine.resolver.invalidate_policies()
                    db.audit(user, "subscriber.ip_delete",
                             f"{sub['username']} ip_id={seg[3]}", self.client_ip)
                    return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        # -- subscriber portal (public) ----------------------------------------
        def _portal_cookie_token(self):
            cookie = self.headers.get("Cookie", "")
            for part in cookie.split(";"):
                part = part.strip()
                if part.startswith("giksdns_portal="):
                    return part.split("=", 1)[1]
            return None

        def _portal_subscriber(self):
            token = self._portal_cookie_token()
            if not token:
                return None
            return app.db.query_one(
                "SELECT s.* FROM portal_sessions ps JOIN subscribers s"
                " ON s.id=ps.subscriber_id"
                " WHERE ps.token_hash=? AND ps.expires_at>?",
                (auth.hash_token(token), time.time()))

        def _portal(self, method, seg):
            db = app.db
            smart = app.engine.resolver.smart
            if len(seg) == 2 and seg[1] == "login" and method == "POST":
                body = self._body_json()
                username = (body.get("username") or "").strip()
                password = body.get("password") or ""
                key = (self.client_ip, username)
                now = time.time()
                failures = [t for t in app.portal_login_failures.get(key, [])
                            if now - t < 300]
                if len(failures) >= 10:
                    raise ApiError(429, "rate_limited",
                                   "تلاش‌های ناموفق زیاد است؛ چند دقیقه صبر کنید")
                sub = db.query_one(
                    "SELECT * FROM subscribers WHERE username=?", (username,))
                if not sub or not auth.verify_password(password,
                                                       sub["password_hash"]):
                    failures.append(now)
                    app.portal_login_failures[key] = failures
                    raise ApiError(401, "unauthorized",
                                   "نام کاربری یا رمز عبور نادرست است")
                if not sub.get("enabled", 1):
                    raise ApiError(403, "subscriber_disabled",
                                   "حساب شما غیرفعال است")
                if sub.get("expires_at") and sub["expires_at"] <= now:
                    raise ApiError(403, "subscriber_expired",
                                   "اشتراک شما تمام شده است")
                app.portal_login_failures.pop(key, None)
                token = auth.new_token()
                db.execute(
                    "INSERT INTO portal_sessions(token_hash,subscriber_id,expires_at)"
                    " VALUES(?,?,?)",
                    (auth.hash_token(token), sub["id"],
                     now + PORTAL_SESSION_TTL))
                secure = ("; Secure" if self.headers.get("X-Forwarded-Proto")
                          == "https" else "")
                db.audit({"id": None, "username": f"subscriber:{username}"},
                         "portal.login", "", self.client_ip)
                return self._send(200, {"ok": True, "subscriber": {
                    "username": sub["username"], "name": sub.get("name")}},
                    headers={"Set-Cookie":
                             f"giksdns_portal={token}; Path=/; HttpOnly;"
                             f" SameSite=Lax; Max-Age={PORTAL_SESSION_TTL}{secure}"})
            if len(seg) == 2 and seg[1] == "logout" and method == "POST":
                token = self._portal_cookie_token()
                if token:
                    db.execute("DELETE FROM portal_sessions WHERE token_hash=?",
                               (auth.hash_token(token),))
                return self._send(200, {"ok": True}, headers={
                    "Set-Cookie": "giksdns_portal=; Path=/; Max-Age=0;"
                                  " HttpOnly; SameSite=Lax"})
            sub = self._portal_subscriber()
            if not sub:
                raise ApiError(401, "unauthorized", "portal login required")
            current_ip = self.client_ip
            ips = db.query(
                "SELECT * FROM subscriber_ips WHERE subscriber_id=?"
                " ORDER BY created_at", (sub["id"],))
            registered = any(r["ip"] == current_ip for r in ips)
            if len(seg) == 2 and seg[1] == "me" and method == "GET":
                panel_domain = smart.panel_domain() or None
                return self._send(200, {
                    "subscriber": {
                        "username": sub["username"], "name": sub.get("name"),
                        "enabled": bool(sub.get("enabled", 1)),
                        "expires_at": sub.get("expires_at"),
                        "max_ips": sub.get("max_ips") or 3},
                    "current_ip": current_ip,
                    "ip_registered": registered,
                    "ips": ips,
                    "dns": {
                        "ipv4": smart.public_ip(),
                        "doh_url": (f"https://{panel_domain}/dns-query"
                                    if panel_domain else None),
                        "dot_host": panel_domain},
                    "access_mode": smart.access_mode(),
                    "smartdns_enabled": smart.smartdns_enabled(),
                    "sni_proxy_enabled": smart.sni_proxy_enabled(),
                    "quota": self._portal_quota(sub),
                })
            if len(seg) == 2 and seg[1] == "status" and method == "GET":
                recent_rows = [enrich_query(r) for r in db.query(
                    _QUERY_SELECT +
                    " WHERE q.client_ip=? AND q.ts>?"
                    " ORDER BY q.id DESC LIMIT 20",
                    (current_ip, time.time() - 3600))]
                recent = db.query_one(
                    "SELECT COUNT(*) c FROM query_log WHERE client_ip=?"
                    " AND ts>?", (current_ip, time.time() - 3600))["c"]
                return self._send(200, {
                    "current_ip": current_ip,
                    "registered": registered,
                    "ip_registered": registered,
                    "recent_queries": recent_rows,
                    "recent_queries_count": recent,
                    "recent_queries_from_ip": recent,
                    "smart_test_domain": smart.smart_test_domain(),
                    "access_mode": smart.access_mode(),
                    "smartdns_enabled": smart.smartdns_enabled(),
                    "quota": self._portal_quota(sub),
                })
            if len(seg) == 2 and seg[1] == "register-ip" and method == "POST":
                body = self._body_json()
                if not sub.get("enabled", 1):
                    raise ApiError(403, "subscriber_disabled",
                                   "حساب شما غیرفعال است")
                if sub.get("expires_at") and sub["expires_at"] <= time.time():
                    raise ApiError(403, "subscriber_expired",
                                   "اشتراک شما تمام شده است")
                ip = validate_ip(current_ip)
                own = db.query_one(
                    "SELECT * FROM subscriber_ips WHERE subscriber_id=? AND ip=?",
                    (sub["id"], ip))
                if own:
                    db.execute(
                        "UPDATE subscriber_ips SET last_seen=? WHERE id=?",
                        (time.time(), own["id"]))
                    return self._send(200, {"ok": True, "ip": ip,
                                            "already_registered": True,
                                            "item": own})
                other = db.query_one(
                    "SELECT id FROM subscriber_ips WHERE ip=?", (ip,))
                if other:
                    raise ApiError(409, "ip_bound_conflict",
                                   "این IP قبلاً برای کاربر دیگری ثبت شده است")
                if len(ips) >= (sub.get("max_ips") or 3):
                    raise ApiError(409, "max_ips",
                                   "به سقف تعداد IP مجاز رسیده‌اید؛"
                                   " یکی از IPهای قبلی را حذف کنید")
                ip_id = db.execute(
                    "INSERT INTO subscriber_ips(subscriber_id,ip,label,"
                    "created_at,last_seen) VALUES(?,?,?,?,?)",
                    (sub["id"], ip, (body.get("label") or None),
                     time.time(), time.time()))
                app.engine.resolver.invalidate_policies()
                db.audit({"id": None,
                          "username": f"subscriber:{sub['username']}"},
                         "portal.register_ip", ip, self.client_ip)
                return self._send(201, {"ok": True, "ip": ip,
                                        "already_registered": False,
                                        "item": db.query_one(
                                            "SELECT * FROM subscriber_ips"
                                            " WHERE id=?", (ip_id,))})
            if len(seg) == 3 and seg[1] == "api" and seg[2] == "usage" \
                    and method == "GET":
                return self._portal_usage(sub)
            if len(seg) == 3 and seg[1] == "ips" and seg[2].isdigit() \
                    and method == "DELETE":
                row = db.query_one(
                    "SELECT * FROM subscriber_ips WHERE id=? AND subscriber_id=?",
                    (int(seg[2]), sub["id"]))
                if not row:
                    raise ApiError(404, "not_found", "ip not found")
                db.execute("DELETE FROM subscriber_ips WHERE id=?", (row["id"],))
                app.engine.resolver.invalidate_policies()
                db.audit({"id": None,
                          "username": f"subscriber:{sub['username']}"},
                         "portal.ip_delete", row["ip"], self.client_ip)
                return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")


        def _portal_quota(self, sub):
            """Quota block for portal responses (v0.6.0)."""
            view = app.engine.resolver.smart.quota_view(sub)
            return {
                "limit_gb": view["traffic_limit_gb"],
                "period_days": view["traffic_period_days"],
                "used_bytes": view["traffic_used_bytes"],
                "remaining_bytes": view["traffic_remaining_bytes"],
                "percent": view["traffic_percent"],
                "exceeded": view["quota_exceeded"],
                "reset_at": view["traffic_reset_at"],
            }

        def _portal_usage(self, sub):
            """Usage stats for the logged-in subscriber (v0.4.0)."""
            import datetime
            db = app.db
            ips = [r["ip"] for r in db.query(
                "SELECT ip FROM subscriber_ips WHERE subscriber_id=?",
                (sub["id"],))]
            today = datetime.date.today()
            days = [today - datetime.timedelta(days=6 - i) for i in range(7)]
            starts = [datetime.datetime.combine(d, datetime.time.min)
                      .timestamp() for d in days]
            last_7_days = []
            for day, start in zip(days, starts):
                row = {"queries": 0, "blocked": 0}
                if ips:
                    marks = ",".join("?" * len(ips))
                    row = db.query_one(
                        "SELECT COUNT(*) queries,"
                        " COALESCE(SUM(blocked),0) blocked FROM query_log"
                        f" WHERE client_ip IN ({marks})"
                        " AND ts>=? AND ts<?",
                        (*ips, start, start + 86400)) or row
                last_7_days.append({"date": day.isoformat(),
                                    "queries": row["queries"] or 0,
                                    "blocked": row["blocked"] or 0})
            top_domains = []
            if ips:
                marks = ",".join("?" * len(ips))
                top_domains = db.query(
                    "SELECT qname, COUNT(*) count FROM query_log"
                    f" WHERE client_ip IN ({marks}) AND ts>=?"
                    " AND qname IS NOT NULL AND qname<>''"
                    " GROUP BY qname ORDER BY count DESC, qname LIMIT 10",
                    (*ips, starts[0]))
            return self._send(200, {
                "today": {"queries": last_7_days[-1]["queries"],
                          "blocked": last_7_days[-1]["blocked"]},
                "last_7_days": last_7_days,
                "top_domains": top_domains,
                "quota": self._portal_quota(sub),
            })

        # -- SmartDNS categories / custom domains --------------------------------
        def _smart(self, method, seg, body, user):
            db = app.db
            smart = app.engine.resolver.smart
            if len(seg) == 1 and method == "GET":
                return self._send(200, {
                    "settings": smart.settings_view(),
                    "categories": smart.categories_view(),
                    "custom_domains": db.query(
                        "SELECT * FROM smart_domains ORDER BY domain"),
                    "stats": smart.stats(),
                })
            require_role(user, "admin")
            if len(seg) == 2 and seg[1] == "settings" and method == "PUT":
                if body.get("access_mode") is not None:
                    if body["access_mode"] not in ("public", "whitelist"):
                        raise ValidationError(
                            "access_mode must be public or whitelist")
                    db.set_setting("access_mode", body["access_mode"])
                for key in ("smartdns_enabled", "sni_proxy_enabled",
                            "downloads_via_proxy"):
                    if body.get(key) is not None:
                        db.set_setting(key, "1" if body[key] else "0")
                categories = body.get("categories")
                if isinstance(categories, dict):
                    for key, value in categories.items():
                        if key not in CATEGORY_KEYS:
                            raise ValidationError(
                                f"unknown smart category: {key}")
                        db.set_setting(f"smart_cat_{key}",
                                       "1" if value else "0")
                db.audit(user, "smart.settings", "", self.client_ip)
                return self._send(200, {
                    "settings": smart.settings_view(),
                    "categories": smart.categories_view()})
            if len(seg) == 2 and seg[1] == "domains" and method == "POST":
                domain = validate_domain(body.get("domain"))
                try:
                    domain_id = db.execute(
                        "INSERT INTO smart_domains(domain,enabled,note)"
                        " VALUES(?,?,?)",
                        (domain, 0 if body.get("enabled") is False else 1,
                         (body.get("note") or None)))
                except Exception:
                    raise ApiError(409, "exists", "این دامنه در لیست هوشمند هست")
                smart.invalidate_custom()
                db.audit(user, "smart.domain_create", domain, self.client_ip)
                return self._send(201, db.query_one(
                    "SELECT * FROM smart_domains WHERE id=?", (domain_id,)))
            if len(seg) == 3 and seg[1] == "domains" and seg[2].isdigit():
                row = db.query_one("SELECT * FROM smart_domains WHERE id=?",
                                   (int(seg[2]),))
                if not row:
                    raise ApiError(404, "not_found", "smart domain not found")
                if method == "PUT":
                    domain = validate_domain(body.get("domain") or row["domain"])
                    db.execute(
                        "UPDATE smart_domains SET domain=?,enabled=?,note=?"
                        " WHERE id=?",
                        (domain,
                         (0 if body.get("enabled") in (False, 0) else 1)
                         if "enabled" in body else row["enabled"],
                         body.get("note", row.get("note")), row["id"]))
                    smart.invalidate_custom()
                    db.audit(user, "smart.domain_update", domain, self.client_ip)
                    return self._send(200, db.query_one(
                        "SELECT * FROM smart_domains WHERE id=?", (row["id"],)))
                if method == "DELETE":
                    db.execute("DELETE FROM smart_domains WHERE id=?",
                               (row["id"],))
                    smart.invalidate_custom()
                    db.audit(user, "smart.domain_delete", row["domain"],
                             self.client_ip)
                    return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        # -- v0.4.0: rewrites / clients / policy / system / alerts --------------
        @staticmethod
        def _rewrite_view(row):
            return {"id": row["id"], "domain": row["domain"],
                    "answer": row["answer"], "qtype": row["qtype"],
                    "enabled": bool(row.get("enabled", 1)),
                    "note": row.get("note"),
                    "created_at": row.get("created_at")}

        def _validate_rewrite(self, body, current=None):
            current = current or {}
            domain = validate_domain(body.get("domain") or current.get("domain"))
            qtype = str(body.get("qtype") or current.get("qtype")
                        or "A").upper()
            if qtype not in ("A", "AAAA", "CNAME"):
                raise ValidationError("qtype must be A, AAAA or CNAME")
            answer = str(body.get("answer")
                         if body.get("answer") is not None
                         else current.get("answer") or "").strip()
            if not answer:
                raise ValidationError("answer is required")
            if qtype == "A":
                try:
                    answer = str(ipaddress.IPv4Address(answer))
                except ValueError:
                    raise ValidationError(
                        "A rewrite answer must be a valid IPv4 address")
            elif qtype == "AAAA":
                try:
                    answer = str(ipaddress.IPv6Address(answer))
                except ValueError:
                    raise ValidationError(
                        "AAAA rewrite answer must be a valid IPv6 address")
            else:
                answer = validate_domain(answer)
            enabled = current.get("enabled", 1)
            if "enabled" in body:
                enabled = 0 if body["enabled"] in (False, 0) else 1
            note = body.get("note", current.get("note"))
            return domain, answer, qtype, enabled, (note or None)

        def _rewrites(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                return self._send(200, {"items": [
                    self._rewrite_view(r) for r in db.query(
                        "SELECT * FROM rewrites ORDER BY domain, qtype")]})
            require_role(user, "admin", "operator")
            if len(seg) == 1 and method == "POST":
                domain, answer, qtype, enabled, note = \
                    self._validate_rewrite(body)
                rid = db.execute(
                    "INSERT INTO rewrites(domain,answer,qtype,enabled,note,"
                    "created_at) VALUES(?,?,?,?,?,?)",
                    (domain, answer, qtype, enabled, note, time.time()))
                app.engine.resolver.invalidate_rewrites()
                db.audit(user, "rewrite.create",
                         f"{domain} {qtype} {answer}", self.client_ip)
                return self._send(201, self._rewrite_view(db.query_one(
                    "SELECT * FROM rewrites WHERE id=?", (rid,))))
            if len(seg) == 2 and seg[1].isdigit():
                row = db.query_one("SELECT * FROM rewrites WHERE id=?",
                                   (int(seg[1]),))
                if not row:
                    raise ApiError(404, "not_found", "rewrite not found")
                if method == "GET":
                    return self._send(200, self._rewrite_view(row))
                if method == "PUT":
                    domain, answer, qtype, enabled, note = \
                        self._validate_rewrite(body, row)
                    db.execute(
                        "UPDATE rewrites SET domain=?,answer=?,qtype=?,"
                        "enabled=?,note=? WHERE id=?",
                        (domain, answer, qtype, enabled, note, row["id"]))
                    app.engine.resolver.invalidate_rewrites()
                    db.audit(user, "rewrite.update",
                             f"{domain} {qtype} {answer}", self.client_ip)
                    return self._send(200, self._rewrite_view(db.query_one(
                        "SELECT * FROM rewrites WHERE id=?", (row["id"],))))
                if method == "DELETE":
                    db.execute("DELETE FROM rewrites WHERE id=?", (row["id"],))
                    app.engine.resolver.invalidate_rewrites()
                    db.audit(user, "rewrite.delete", row["domain"],
                             self.client_ip)
                    return self._send(200, {"ok": True})
            raise ApiError(404, "not_found", "endpoint not found")

        def _clients(self, method, seg, body, user):
            db = app.db
            if len(seg) == 1 and method == "GET":
                rows = db.query(
                    "SELECT client_ip AS ip, COUNT(*) queries,"
                    " COALESCE(SUM(blocked),0) blocked, MAX(ts) last_seen"
                    " FROM query_log WHERE client_ip IS NOT NULL"
                    " AND client_ip<>'' GROUP BY client_ip")
                by_ip = {r["ip"]: r for r in rows}
                names = {r["ip"]: r["name"] for r in
                         db.query("SELECT * FROM client_names")}
                subs = {}
                for r in db.query(
                        "SELECT si.ip, s.username, s.name AS subscriber_name"
                        " FROM subscriber_ips si JOIN subscribers s"
                        " ON s.id=si.subscriber_id ORDER BY si.id"):
                    subs.setdefault(r["ip"], r)
                for ip in list(names) + list(subs):
                    by_ip.setdefault(ip, {"ip": ip, "queries": 0,
                                          "blocked": 0, "last_seen": None})
                items = []
                for ip, row in by_ip.items():
                    sub = subs.get(ip) or {}
                    items.append({
                        "ip": ip, "client_ip": ip,
                        "name": names.get(ip),
                        "client_name": names.get(ip),
                        "username": sub.get("username"),
                        "subscriber_name": sub.get("subscriber_name"),
                        "queries": row["queries"],
                        "query_count": row["queries"],
                        "blocked": row["blocked"],
                        "last_seen": row["last_seen"],
                    })
                items.sort(key=lambda r: (r["last_seen"] or 0, r["queries"]),
                           reverse=True)
                return self._send(200, {"items": items[:500]})
            if len(seg) == 3 and seg[2] == "name" and method == "PUT":
                require_role(user, "admin", "operator")
                from urllib.parse import unquote
                ip = validate_ip(unquote(seg[1]))
                name = str(body.get("name") or "").strip()[:128]
                if name:
                    db.execute(
                        "INSERT INTO client_names(ip,name,updated_at)"
                        " VALUES(?,?,?) ON CONFLICT(ip) DO UPDATE SET"
                        " name=excluded.name, updated_at=excluded.updated_at",
                        (ip, name, time.time()))
                else:
                    db.execute("DELETE FROM client_names WHERE ip=?", (ip,))
                db.audit(user, "client.name", f"{ip} -> {name or '(cleared)'}",
                         self.client_ip)
                return self._send(200, {"ok": True, "ip": ip,
                                        "name": name or None,
                                        "client_name": name or None})
            raise ApiError(404, "not_found", "endpoint not found")

        def _subscriber_policy(self, sub, body, user):
            db = app.db
            current = parse_policy_row(db.query_one(
                "SELECT * FROM subscriber_policies WHERE subscriber_id=?",
                (sub["id"],)))
            policy = dict(current)
            if body.get("block_categories") is not None:
                cats = body["block_categories"]
                if not isinstance(cats, list):
                    raise ValidationError("block_categories must be a list")
                cats = [str(c).strip().lower() for c in cats]
                unknown = [c for c in cats if c not in POLICY_CATEGORY_KEYS]
                if unknown:
                    raise ValidationError(
                        "unknown policy categories: " + ", ".join(unknown)
                        + " (valid: " + ", ".join(POLICY_CATEGORY_KEYS) + ")")
                policy["block_categories"] = sorted(set(cats))
            if body.get("safe_search") is not None:
                policy["safe_search"] = bool(body["safe_search"])
            for key in ("custom_block", "custom_allow"):
                if body.get(key) is not None:
                    values = body[key]
                    if isinstance(values, str):
                        values = self._as_list(values)
                    if not isinstance(values, list) or len(values) > 500:
                        raise ValidationError(
                            f"{key} must be a list of at most 500 domains")
                    policy[key] = sorted({validate_domain(v)
                                           for v in values})
            db.execute(
                "INSERT INTO subscriber_policies(subscriber_id,"
                "block_categories,safe_search,custom_block,custom_allow,"
                "updated_at) VALUES(?,?,?,?,?,?)"
                " ON CONFLICT(subscriber_id) DO UPDATE SET"
                " block_categories=excluded.block_categories,"
                " safe_search=excluded.safe_search,"
                " custom_block=excluded.custom_block,"
                " custom_allow=excluded.custom_allow,"
                " updated_at=excluded.updated_at",
                (sub["id"], json.dumps(policy["block_categories"]),
                 1 if policy["safe_search"] else 0,
                 json.dumps(policy["custom_block"]),
                 json.dumps(policy["custom_allow"]), time.time()))
            app.engine.resolver.invalidate_policies()
            db.audit(user, "subscriber.policy", sub["username"],
                     self.client_ip)
            return self._send(200, dict(policy, ok=True, policy=policy))

        def _alert_test(self, body, user):
            raw = body.get("alert_webhook_url", body.get("url"))
            if raw is None:
                raw = app.db.get_setting("alert_webhook_url", "")
            try:
                url = alerts.validate_webhook_url(str(raw or ""))
            except ValueError as err:
                raise ValidationError(str(err))
            if not url:
                raise ApiError(422, "webhook",
                               "alert webhook URL is not configured")
            result = alerts.post_webhook(url, {
                "text": "GiksDNS test alert", "event": "test",
                "ts": time.time()}, timeout=5)
            app.db.audit(user, "settings.alert_test",
                         f"status={result['status']}", self.client_ip)
            return self._send(200, result)

        def _analytics_history(self, days):
            days = self._safe_int(days, 7, 1, 30)
            now_hour = int(time.time() // 3600) * 3600
            first = now_hour - (days * 24 - 1) * 3600
            rows = {int(r["bucket"]): r for r in app.db.query(
                "SELECT CAST(ts/3600 AS INTEGER)*3600 AS bucket,"
                " COUNT(*) total,"
                " SUM(CASE WHEN blocked=1 OR result IN"
                "   ('BLOCKED','BLOCKED_POLICY') THEN 1 ELSE 0 END) blocked,"
                " SUM(CASE WHEN result IN ('REFUSED','WHITELIST_REFUSED',"
                "   'RATE_LIMITED') THEN 1 ELSE 0 END) refused,"
                " SUM(CASE WHEN result='SMART' THEN 1 ELSE 0 END) smart,"
                " SUM(CASE WHEN cache_hit=1 OR result IN ('CACHE','STALE')"
                "   THEN 1 ELSE 0 END) cache"
                " FROM query_log WHERE ts>=? GROUP BY bucket", (first,))}
            items = []
            for i in range(days * 24):
                bucket = first + i * 3600
                row = rows.get(bucket) or {}
                items.append({
                    "hour_ts": bucket,
                    "total": row.get("total") or 0,
                    "blocked": row.get("blocked") or 0,
                    "refused": row.get("refused") or 0,
                    "smart": row.get("smart") or 0,
                    "cache": row.get("cache") or 0,
                })
            return {"days": days, "items": items}

        def _system_resources(self):
            db = app.db
            cpu_percent = None
            try:
                def cpu_times():
                    with open("/proc/stat") as fh:
                        parts = [int(v) for v in fh.readline().split()[1:]]
                    return sum(parts), parts[3] + (parts[4] if len(parts) > 4
                                                   else 0)
                total1, idle1 = cpu_times()
                time.sleep(0.05)
                total2, idle2 = cpu_times()
                if total2 > total1:
                    cpu_percent = round(
                        100.0 * (1 - (idle2 - idle1) / (total2 - total1)), 1)
            except Exception:
                cpu_percent = None
            if cpu_percent is None:
                try:
                    cpu_percent = round(min(
                        100.0, 100.0 * os.getloadavg()[0]
                        / (os.cpu_count() or 1)), 1)
                except Exception:
                    cpu_percent = 0.0
            memory = {"used_bytes": 0, "total_bytes": 0, "percent": 0.0}
            try:
                info = {}
                with open("/proc/meminfo") as fh:
                    for line in fh:
                        key, _, rest = line.partition(":")
                        info[key] = int(rest.split()[0]) * 1024
                total = info.get("MemTotal", 0)
                available = info.get("MemAvailable", info.get("MemFree", 0))
                if total:
                    memory = {"used_bytes": total - available,
                              "total_bytes": total,
                              "percent": round(
                                  100.0 * (total - available) / total, 1)}
            except Exception:
                pass
            disk = {"used_bytes": 0, "total_bytes": 0, "percent": 0.0}
            try:
                base = (os.path.dirname(os.path.abspath(db.path))
                        if db.path != ":memory:" else "/")
                usage = shutil.disk_usage(base)
                disk = {"used_bytes": usage.used, "total_bytes": usage.total,
                        "percent": round(
                            100.0 * usage.used / usage.total, 1)
                        if usage.total else 0.0}
            except Exception:
                pass
            try:
                with open("/proc/uptime") as fh:
                    uptime = int(float(fh.read().split()[0]))
            except Exception:
                uptime = int(time.time() - app.started_at)
            try:
                load = [round(v, 2) for v in os.getloadavg()]
            except Exception:
                load = [0.0, 0.0, 0.0]
            db_size = 0
            if db.path != ":memory:":
                for suffix in ("", "-wal", "-shm"):
                    try:
                        db_size += os.path.getsize(db.path + suffix)
                    except OSError:
                        pass
            return {
                "cpu_percent": cpu_percent,
                "memory": memory,
                "disk": disk,
                "uptime_seconds": uptime,
                "load_average": load,
                "version": app.version,
                "python": platform.python_version(),
                "db_size_bytes": db_size,
                "query_log_rows": db.query_one(
                    "SELECT COUNT(*) c FROM query_log")["c"],
                "cache_entries": app.engine.resolver.cache.size,
            }

        def _update_check(self):
            now = time.time()
            with app.update_lock:
                cached = app.update_cache
                if cached and now - cached[0] < 6 * 3600:
                    return cached[1]
            current = app.version
            payload = {"current": current, "latest": None,
                       "update_available": False, "error": None}
            try:
                request = urllib.request.Request(
                    "https://raw.githubusercontent.com/rayangiks54/"
                    "GiksDNS/main/VERSION",
                    headers={"User-Agent": "GiksDNS update-check"})
                with urllib.request.urlopen(request, timeout=5) as resp:
                    latest = resp.read(1024).decode(
                        "utf-8", "replace").strip()
                if not re.match(r"^\d+(\.\d+){1,3}$", latest):
                    raise ValueError(f"unexpected VERSION content: {latest!r}")
                def parts(v):
                    return tuple(int(x) for x in v.split("."))
                payload["latest"] = latest
                payload["update_available"] = parts(latest) > parts(current)
            except Exception as err:  # offline is a normal state
                payload["error"] = str(err)
            with app.update_lock:
                app.update_cache = (now, payload)
            return payload

        # -- tools / DoH --------------------------------------------------------------
        def _lookup(self, body):
            name = (body.get("name") or "").strip().rstrip(".").lower()
            qtype = (body.get("type") or "A").upper()
            if not name or qtype not in dns_wire.TYPE_CODES:
                raise ValidationError("name and a valid type are required")
            packet = dns_wire.build_query_packet(name, qtype, txid=secrets.randbelow(65536))
            started = time.time()
            if body.get("source") == "upstream":
                ups = app.db.get_setting("upstreams", "1.1.1.1").split(",")
                response = app.engine.resolver.forward(packet, ups)
                if response is None:
                    raise ApiError(502, "upstream", "upstream did not respond")
            else:
                response = app.engine.handle(packet, "127.0.0.1")
            if not response:
                raise ApiError(502, "upstream", "no DNS response")
            latency = round((time.time() - started) * 1000, 2)
            try:
                rcode, _an, _ttl, answers = dns_wire.parse_response_meta(response)
            except Exception:
                raise ApiError(502, "upstream", "malformed DNS response")
            return self._send(200, {
                "name": name, "type": qtype,
                "rcode": dns_wire.RCODE_NAMES.get(rcode, str(rcode)),
                "answers": answers, "latency_ms": latency})

        def _doh(self, method, query):
            # Public by default since v0.2.0 (rate-limited in the engine);
            # set doh_public=0 to require authentication again.
            if app.db.get_setting("doh_public", "1") != "1":
                self._authenticate(csrf_required=False)
            if method == "POST":
                packet = self._read_body()
                if len(packet) > 65535:
                    raise ApiError(413, "too_large", "DNS packet too large")
            elif method != "GET":
                raise ApiError(405, "method_not_allowed", "method not allowed")
            elif query.get("dns"):
                try:
                    packet = base64.urlsafe_b64decode(query["dns"] + "==")
                except Exception:
                    raise ApiError(400, "doh", "invalid base64url dns parameter")
            elif query.get("name"):
                qtype = (query.get("type") or "A").upper()
                if qtype not in dns_wire.TYPE_CODES:
                    raise ApiError(400, "doh", "invalid DNS record type")
                packet = dns_wire.build_query_packet(
                    query["name"], qtype, txid=secrets.randbelow(65536))
            else:
                raise ApiError(400, "doh", "provide ?name=&type= or ?dns= or POST wireformat")
            response = app.engine.handle(packet, self.client_ip, "doh")
            if response is None:
                raise ApiError(400, "doh", "malformed DNS packet")
            accept = self.headers.get("Accept", "")
            if query.get("name") and "application/dns-json" in accept or \
                    (query.get("name") and method == "GET" and not query.get("dns")
                     and "application/dns-message" not in accept):
                try:
                    rcode, _an, _ttl, answers = dns_wire.parse_response_meta(response)
                except Exception:
                    raise ApiError(502, "doh", "malformed DNS response")
                return self._send(200, {
                    "Status": rcode,
                    "Question": [{"name": query["name"],
                                  "type": dns_wire.TYPE_CODES.get(
                                      (query.get("type") or "A").upper(), 1)}],
                    "Answer": [{"name": a["name"],
                                "type": dns_wire.TYPE_CODES.get(a["type"], 1),
                                "TTL": a["ttl"], "data": a["content"]} for a in answers],
                }, "application/dns-json")
            return self._send(200, response, "application/dns-message")

    return Handler


def serve(app, host, port):
    ThreadingHTTPServer.allow_reuse_address = True
    ThreadingHTTPServer.daemon_threads = True
    ThreadingHTTPServer.block_on_close = False
    server = ThreadingHTTPServer((host, port), make_handler(app))
    server.daemon_threads = True
    return server
