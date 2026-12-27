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
import threading

from . import auth
from .api import App, serve
from .db import Database, start_log_pruner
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


def ensure_admin(db):
    if db.query_one("SELECT id FROM users LIMIT 1"):
        return
    username = os.environ.get("GIKSDNS_ADMIN_USERNAME", "admin")
    password = os.environ.get("GIKSDNS_ADMIN_PASSWORD")
    if not password:
        password = secrets.token_urlsafe(12)
        print(f"[GiksDNS] No admin password set. Generated admin password: {password}")
        print("[GiksDNS] Log in and change it, or set GIKSDNS_ADMIN_PASSWORD.")
    import time
    db.execute(
        "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
        (username, auth.hash_password(password), "admin", time.time()))
    print(f"[GiksDNS] Created admin user '{username}'")


def main():
    app = build_app()
    ensure_admin(app.db)

    dns_host = os.environ.get("GIKSDNS_DNS_HOST", "0.0.0.0")
    dns_port = int(os.environ.get("GIKSDNS_DNS_PORT", "53"))
    http_host = os.environ.get("GIKSDNS_HTTP_HOST", "0.0.0.0")
    http_port = int(os.environ.get("GIKSDNS_HTTP_PORT", "8080"))

    dns_server = DNSServer(app.engine, dns_host, dns_port).start()
    print(f"[GiksDNS] DNS listening on {dns_host}:{dns_server.port} (udp+tcp)")

    # DNS-over-TLS on 853, using the panel domain's Caddy certificate.
    # Starts in the background and retries until the cert exists.
    dot_port = int(os.environ.get("GIKSDNS_DOT_PORT", "853"))
    dot_server = DoTServer(
        app.engine, dns_host, dot_port,
        panel_domain=os.environ.get("GIKSDNS_PANEL_DOMAIN")
        or os.environ.get("PANEL_DOMAIN")).start()

    # Remote blocklist auto-refresh (background, never fatal).
    app.engine.resolver.start_blocklist_refresher()

    # Hourly log-retention prune (log_retention_days, 0 = forever).
    start_log_pruner(app.db)

    # SNI/Host relay on 80/443 (v0.3.0): panel traffic is forwarded to
    # Caddy, authorized smart-domain traffic to the real origin. Bind
    # failures (local dev) are logged, never fatal. GIKSDNS_SNI_ENABLED=0
    # disables it (tests).
    sni_proxy = start_sni_proxy(app.db, app.engine.resolver)

    monitor = HealthMonitor(app.db)
    monitor.start()

    http_server = serve(app, http_host, http_port)
    print(f"[GiksDNS] Panel listening on http://{http_host}:{http_port}")
    try:
        http_server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        monitor.stop()
        if sni_proxy is not None:
            sni_proxy.stop()
        dot_server.stop()
        dns_server.stop()
        http_server.shutdown()


if __name__ == "__main__":
    main()
