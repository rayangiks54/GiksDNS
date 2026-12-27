"""HTTP API + static panel + DoH + DDNS. Stdlib http.server only."""
import base64
import hashlib
import hmac
import ipaddress
import json
import mimetypes
import os
import re
import secrets
import socket
import struct
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import auth, dns_wire, health
from .validation import (
    ValidationError, validate_cidr, validate_domain, validate_hostname,
    validate_ip, validate_password, validate_record, validate_record_name,
    validate_username,
)

VERSION_FALLBACK = "0.2.0"
SESSION_TTL = 7 * 24 * 3600
ROLES = ("admin", "operator", "viewer")


def load_version():
    for path in ("VERSION", os.path.join(os.path.dirname(__file__), "..", "VERSION")):
        try:
            with open(path) as fh:
                return fh.read().strip()
        except OSError:
            continue
    return VERSION_FALLBACK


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

        # -- plumbing ---------------------------------------------------------
        def log_message(self, *args):
            pass

        def do_GET(self):
            self._dispatch("GET")

        def do_POST(self):
            self._dispatch("POST")

        def do_PUT(self):
            self._dispatch("PUT")

        def do_DELETE(self):
            self._dispatch("DELETE")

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
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Referrer-Policy", "no-referrer")
            for key, value in (headers or {}).items():
                self.send_header(key, value)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def _error(self, err):
            self._send(err.status, {"error": {"code": err.code, "message": err.message}})

        def _body_json(self):
            length = int(self.headers.get("Content-Length") or 0)
            if length > 5 * 1024 * 1024:
                raise ApiError(413, "too_large", "request body too large")
            raw = self.rfile.read(length) if length else b"{}"
            try:
                return json.loads(raw or b"{}")
            except json.JSONDecodeError:
                raise ApiError(400, "bad_json", "invalid JSON body")

        def _session_token(self):
            cookie = self.headers.get("Cookie", "")
            for part in cookie.split(";"):
                part = part.strip()
                if part.startswith("giksdns_session="):
                    return part.split("=", 1)[1]
            return None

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
            if csrf_required and self.command in ("POST", "PUT", "DELETE"):
                sent = self.headers.get("X-CSRF-Token", "")
                if not hmac.compare_digest(sent, app.csrf_for(token)):
                    raise ApiError(403, "csrf", "missing or invalid CSRF token")
            return user

        # -- routing ----------------------------------------------------------
        def _dispatch(self, method):
            parsed = urlparse(self.path)
            path = parsed.path.rstrip("/") or "/"
            query = {k: v[0] for k, v in parse_qs(parsed.query).items()}
            try:
                if path == "/" or path.startswith("/static/") or path in ("/app.js", "/app.css"):
                    return self._static(path)
                if path == "/ddns/update":
                    return self._ddns_update(query)
                if path == "/dns-query":
                    return self._doh(method, query)
                if path == "/metrics" and method == "GET":
                    return self._metrics()
                if path.startswith("/api/v1/"):
                    return self._api(method, path[len("/api/v1"):], query)
                raise ApiError(404, "not_found", "not found")
            except ApiError as err:
                self._error(err)
            except ValidationError as err:
                self._error(ApiError(422, "validation", str(err)))
            except BrokenPipeError:
                pass
            except Exception as err:  # never leak stack traces to clients
                self._error(ApiError(500, "internal", f"internal error: {err}"))

        def _static(self, path):
            name = "index.html" if path == "/" else path.lstrip("/").removeprefix("static/")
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
                    "Set-Cookie": "giksdns_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"})

            user = self._authenticate()
            body = self._body_json() if method in ("POST", "PUT") else {}
            seg = [s for s in path.split("/") if s]

            if path == "/auth/me" and method == "GET":
                token = self._session_token()
                return self._send(200, {
                    "user": app.public_user(user),
                    "csrf_token": app.csrf_for(token) if token else None})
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
            if path == "/system" and method == "GET":
                return self._send(200, self._system_info())
            if path == "/upstreams/test" and method == "POST":
                ups = self._as_list(body.get("upstreams"))
                for up in ups:
                    validate_ip(up)
                return self._send(200, {
                    "results": app.engine.resolver.test_upstreams(ups)})
            if path == "/queries" and method == "GET":
                limit = min(int(query.get("limit", 100)), 1000)
                return self._send(200, {"items": db.query(
                    "SELECT * FROM query_log ORDER BY id DESC LIMIT ?", (limit,))})
            if path == "/audit" and method == "GET":
                require_role(user, "admin", "operator")
                limit = min(int(query.get("limit", 100)), 1000)
                return self._send(200, {"items": db.query(
                    "SELECT * FROM audit_log ORDER BY id DESC LIMIT ?", (limit,))})

            if seg and seg[0] == "zones":
                return self._zones(method, seg, body, query, user)
            if seg and seg[0] == "records" and len(seg) == 2:
                return self._record_item(method, int(seg[1]), body, user)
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
            if path == "/settings" and method == "GET":
                return self._send(200, self._settings_view())
            if path == "/settings" and method == "PUT":
                require_role(user, "admin")
                return self._settings_update(body, user)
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
            token = app.create_session(user["id"])
            secure = "; Secure" if self.headers.get("X-Forwarded-Proto") == "https" else ""
            app.db.audit(user, "auth.login", "", self.client_ip)
            self._send(200, {"user": app.public_user(user),
                             "csrf_token": app.csrf_for(token)}, headers={
                "Set-Cookie": f"giksdns_session={token}; Path=/; HttpOnly; SameSite=Lax;"
                              f" Max-Age={SESSION_TTL}{secure}"})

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
                "recent_queries": db.query(
                    "SELECT * FROM query_log ORDER BY id DESC LIMIT 20"),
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
            port = int(body.get("port") or (25565 if game_type == "minecraft" else 30120))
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
            view = dict(s)
            view.update({
                "upstreams": s.get("upstreams", ""),
                "allowed_cidrs": s.get("allowed_cidrs", ""),
                "public_resolver": app.engine.resolver.public_resolver(),
                "blocklist_enabled": s.get("blocklist_enabled") == "1",
                "block_response": s.get("block_response", "nxdomain"),
                "log_retention": int(num("log_retention", 20000)),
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
            })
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
                               str(max(0, min(int(body["log_retention"]), 1000000))))
            for key, lo, hi in (("rate_limit_qps", 0, 100000),
                                ("rate_limit_burst", 1, 1000000),
                                ("cache_size", 100, 1000000),
                                ("cache_max_entries", 100, 1000000),
                                ("cache_min_ttl", 0, 86400),
                                ("cache_max_ttl", 0, 604800),
                                ("blocklist_refresh_hours", 0, 8760)):
                if body.get(key) is not None:
                    db.set_setting(key, str(max(lo, min(float(body[key]), hi))))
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
                "dns_port": int(os.environ.get("GIKSDNS_DNS_PORT", "53")),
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
            }

        def _metrics(self):
            self._authenticate(csrf_required=False)
            db = app.db
            resolver = app.engine.resolver
            totals = db.query_one(
                "SELECT COUNT(*) q, COALESCE(SUM(blocked),0) b FROM query_log")
            info = resolver.blocklist_info()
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
            latency = round((time.time() - started) * 1000, 2)
            rcode, _an, _ttl, answers = dns_wire.parse_response_meta(response)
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
                length = int(self.headers.get("Content-Length") or 0)
                packet = self.rfile.read(length)
            elif query.get("dns"):
                try:
                    packet = base64.urlsafe_b64decode(query["dns"] + "==")
                except Exception:
                    raise ApiError(400, "doh", "invalid base64url dns parameter")
            elif query.get("name"):
                packet = dns_wire.build_query_packet(
                    query["name"], (query.get("type") or "A").upper(),
                    txid=secrets.randbelow(65536))
            else:
                raise ApiError(400, "doh", "provide ?name=&type= or ?dns= or POST wireformat")
            response = app.engine.handle(packet, self.client_ip, "doh")
            if response is None:
                raise ApiError(400, "doh", "malformed DNS packet")
            accept = self.headers.get("Accept", "")
            if query.get("name") and "application/dns-json" in accept or \
                    (query.get("name") and method == "GET" and not query.get("dns")
                     and "application/dns-message" not in accept):
                rcode, _an, _ttl, answers = dns_wire.parse_response_meta(response)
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
    server = ThreadingHTTPServer((host, port), make_handler(app))
    server.daemon_threads = True
    return server
