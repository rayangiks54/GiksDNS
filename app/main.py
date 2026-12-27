"""GiksDNS entry point.

Environment:
  GIKSDNS_DB             SQLite path (default ./giksdns.db)
  GIKSDNS_HTTP_HOST/PORT panel bind (default 0.0.0.0:8080)
  GIKSDNS_DNS_HOST/PORT  DNS bind (default 0.0.0.0:53)
  GIKSDNS_ADMIN_USERNAME / GIKSDNS_ADMIN_PASSWORD  first-run admin
  GIKSDNS_SECRET         session/CSRF secret (generated+persisted if unset)
  GIKSDNS_STATIC_DIR     frontend dir (default ./static)
  GIKSDNS_SNI_ENABLED    0 disables the 80/443 SNI relay (default on)
  GIKSDNS_HTTPS_PORT / GIKSDNS_HTTP_PROXY_PORT  SNI relay ports (443/80)
  GIKSDNS_CADDY_HOST     where panel traffic is forwarded (default caddy)
  GIKSDNS_PUBLIC_IP      public IPv4 for smart answers / portal
"""
import os
import secrets
import signal
import threading

from . import auth
from .api import App, serve
from .db import Database, start_auto_backup, start_log_pruner
from .dns_server import DNSEngine, DNSServer, DoTServer
from .health import HealthMonitor
from .sni_proxy import start_from_env as start_sni_proxy


def build_app(db_path=None, static_dir=None):
    db = Database(db_path or os.environ.get("GIKSDNS_DB", "giksdns.db"))
    # The persisted secret wins over the environment: sessions live in
    # the DB and CSRF tokens are derived from this secret, so letting a
    # changed GIKSDNS_SECRET silently take over on restart left every
    # existing session with a permanently invalid CSRF token. The env
    # value only seeds the very first run.
    secret = db.get_setting("server_secret") or os.environ.get("GIKSDNS_SECRET")
    if not secret:
        secret = secrets.token_urlsafe(48)
    db.set_setting("server_secret", secret)
    engine = DNSEngine(db)
    if static_dir is None:
        candidates = [
            os.environ.get("GIKSDNS_STATIC_DIR", ""),
            "static",
            os.path.join(os.path.dirname(__file__), "..", "static"),
        ]
        static_dir = next((c for c in candidates if c and os.path.isdir(c)), "static")
    return App(db, engine, secret, static_dir)


def _env_port(name, default):
    try:
        port = int(os.environ.get(name, str(default)))
    except (TypeError, ValueError):
        return default
    return port if 0 <= port <= 65535 else default


def ensure_admin(db):
    if db.query_one("SELECT id FROM users WHERE role='admin' LIMIT 1"):
        return
    username = os.environ.get("GIKSDNS_ADMIN_USERNAME", "admin")
    password = os.environ.get("GIKSDNS_ADMIN_PASSWORD")
    if not password:
        password = secrets.token_urlsafe(12)
        print(f"[GiksDNS] No admin password set. Generated admin password: {password}")
        print("[GiksDNS] Log in and change it, or set GIKSDNS_ADMIN_PASSWORD.")
    import re
    import time
    username = username.strip()
    if not re.match(r"^[A-Za-z0-9_.-]{3,32}$", username):
        username = "admin"
    existing = db.query_one("SELECT id FROM users WHERE username=?",
                            (username,))
    if existing:
        # No admin exists but the configured username is taken by a
        # non-admin: promote/reset it instead of crashing on UNIQUE.
        db.execute(
            "UPDATE users SET role='admin', password_hash=? WHERE id=?",
            (auth.hash_password(password), existing["id"]))
        db.execute("DELETE FROM sessions WHERE user_id=?", (existing["id"],))
        db.execute("DELETE FROM api_keys WHERE user_id=?", (existing["id"],))
    else:
        db.execute(
            "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
            (username, auth.hash_password(password), "admin", time.time()))
    print(f"[GiksDNS] Created admin user '{username}'")


def main():
    app = build_app()
    ensure_admin(app.db)

    dns_host = os.environ.get("GIKSDNS_DNS_HOST", "0.0.0.0")
    dns_port = _env_port("GIKSDNS_DNS_PORT", 53)
    http_host = os.environ.get("GIKSDNS_HTTP_HOST", "0.0.0.0")
    http_port = _env_port("GIKSDNS_HTTP_PORT", 8080)

    dns_server = DNSServer(app.engine, dns_host, dns_port).start()
    print(f"[GiksDNS] DNS listening on {dns_host}:{dns_server.port} (udp+tcp)")

    # DNS-over-TLS on 853, using the panel domain's Caddy certificate.
    # Starts in the background and retries until the cert exists.
    dot_port = _env_port("GIKSDNS_DOT_PORT", 853)
    dot_server = DoTServer(
        app.engine, dns_host, dot_port,
        panel_domain=os.environ.get("GIKSDNS_PANEL_DOMAIN")
        or os.environ.get("PANEL_DOMAIN")).start()

    # Remote blocklist auto-refresh (background, never fatal).
    blocklist_stop = app.engine.resolver.start_blocklist_refresher()

    # Hourly log-retention prune (log_retention_days, 0 = forever).
    pruner_stop = start_log_pruner(app.db)

    # Scheduled JSON auto-backup beside the DB (v0.7.0;
    # auto_backup_hours=0 disables, auto_backup_keep = retention).
    auto_backup_stop = start_auto_backup(app.db)

    # SNI/Host relay on 80/443 (v0.3.0): panel traffic is forwarded to
    # Caddy, authorized smart-domain traffic to the real origin. Bind
    # failures (local dev) are logged, never fatal. GIKSDNS_SNI_ENABLED=0
    # disables it (tests).
    sni_proxy = start_sni_proxy(app.db, app.engine.resolver)

    monitor = HealthMonitor(app.db)
    monitor.start()

    http_server = serve(app, http_host, http_port)
    print(f"[GiksDNS] Panel listening on http://{http_host}:{http_port}")

    def _shutdown(signum, _frame):
        # shutdown() must run off the serve_forever thread.
        threading.Thread(target=http_server.shutdown, daemon=True).start()

    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            signal.signal(sig, _shutdown)
        except (ValueError, OSError):
            pass
    try:
        http_server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        monitor.stop()
        blocklist_stop.set()
        pruner_stop.set()
        auto_backup_stop.set()
        if sni_proxy is not None:
            sni_proxy.stop()
        dot_server.stop()
        dns_server.stop()
        http_server.server_close()


if __name__ == "__main__":
    main()
