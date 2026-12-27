"""SQLite storage layer. One connection per thread via thread-local."""
import json
import math
import os
import sqlite3
import threading
import time

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'viewer',
    totp_secret TEXT,
    totp_enabled INTEGER NOT NULL DEFAULT 0,
    totp_last_counter INTEGER NOT NULL DEFAULT -1,
    created_at REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at REAL NOT NULL,
    created_at REAL NOT NULL,
    ip TEXT,
    user_agent TEXT
);
CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    key_hash TEXT NOT NULL,
    prefix TEXT NOT NULL,
    created_at REAL NOT NULL,
    last_used_at REAL,
    expires_at REAL
);
CREATE TABLE IF NOT EXISTS zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    created_at REAL NOT NULL,
    serial INTEGER NOT NULL DEFAULT 2026010101
);
CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    ttl INTEGER NOT NULL DEFAULT 3600,
    priority INTEGER,
    port INTEGER,
    weight INTEGER,
    created_at REAL NOT NULL,
    UNIQUE(zone_id, name, type, content)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts REAL NOT NULL, user_id INTEGER, username TEXT,
    action TEXT NOT NULL, details TEXT, ip TEXT
);
CREATE TABLE IF NOT EXISTS query_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts REAL NOT NULL, client_ip TEXT, qname TEXT, qtype TEXT,
    result TEXT, latency_ms REAL, blocked INTEGER NOT NULL DEFAULT 0,
    cache_hit INTEGER NOT NULL DEFAULT 0, protocol TEXT NOT NULL DEFAULT 'udp'
);
CREATE INDEX IF NOT EXISTS idx_query_ts ON query_log(ts);
CREATE INDEX IF NOT EXISTS idx_query_client_ts ON query_log(client_ip, ts);
CREATE INDEX IF NOT EXISTS idx_query_qname_ts ON query_log(qname, ts);
CREATE TABLE IF NOT EXISTS game_servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL, game_type TEXT NOT NULL DEFAULT 'generic',
    zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
    hostname TEXT, ip TEXT NOT NULL, port INTEGER NOT NULL,
    backup_ip TEXT, auto_revert INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'unknown', latency_ms REAL,
    last_check REAL, fail_count INTEGER NOT NULL DEFAULT 0,
    current_ip TEXT, created_at REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS health_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL REFERENCES game_servers(id) ON DELETE CASCADE,
    ts REAL NOT NULL, status TEXT NOT NULL, latency_ms REAL
);
CREATE TABLE IF NOT EXISTS ddns_hosts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE CASCADE,
    hostname TEXT NOT NULL, token_hash TEXT NOT NULL,
    current_ip TEXT, created_at REAL NOT NULL, updated_at REAL,
    UNIQUE(zone_id, hostname)
);
CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL, upstreams TEXT NOT NULL,
    block_ads INTEGER NOT NULL DEFAULT 0,
    block_malware INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS resolver_clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cidr TEXT UNIQUE NOT NULL,
    profile_id INTEGER REFERENCES profiles(id) ON DELETE SET NULL,
    name TEXT, enabled INTEGER NOT NULL DEFAULT 1,
    rate_limit_qps REAL, note TEXT
);
CREATE TABLE IF NOT EXISTS blocklist_remote (
    domain TEXT PRIMARY KEY, source TEXT, updated_at REAL
);
CREATE TABLE IF NOT EXISTS blocklist_custom (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT NOT NULL, list_type TEXT NOT NULL DEFAULT 'deny',
    UNIQUE(domain, list_type)
);
-- v0.3.0: subscribers (portal users, separate from panel users),
-- their registered IPs, portal sessions, smart domains, SNI relay log.
CREATE TABLE IF NOT EXISTS subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    expires_at REAL,
    max_ips INTEGER NOT NULL DEFAULT 3,
    note TEXT,
    created_at REAL NOT NULL,
    -- v0.6.0 traffic quota: routed (SNI relay) bytes per rolling period.
    -- traffic_limit_gb=0 means unlimited.
    traffic_limit_gb REAL NOT NULL DEFAULT 0,
    traffic_period_days INTEGER NOT NULL DEFAULT 30,
    traffic_reset_at REAL NOT NULL DEFAULT 0,
    traffic_alerted_at REAL NOT NULL DEFAULT 0,
    traffic_warned_at REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS subscriber_ips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
    ip TEXT NOT NULL,
    label TEXT,
    created_at REAL NOT NULL,
    last_seen REAL,
    UNIQUE(subscriber_id, ip)
);
CREATE INDEX IF NOT EXISTS idx_subscriber_ips_ip ON subscriber_ips(ip);
CREATE TABLE IF NOT EXISTS portal_sessions (
    token_hash TEXT PRIMARY KEY,
    subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
    expires_at REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS smart_domains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT UNIQUE NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    note TEXT
);
CREATE TABLE IF NOT EXISTS sni_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts REAL NOT NULL, client_ip TEXT, domain TEXT,
    bytes_up INTEGER NOT NULL DEFAULT 0,
    bytes_down INTEGER NOT NULL DEFAULT 0,
    duration_ms REAL, result TEXT
);
CREATE INDEX IF NOT EXISTS idx_sni_ts ON sni_log(ts);
CREATE INDEX IF NOT EXISTS idx_sni_client_ts ON sni_log(client_ip, ts);
CREATE INDEX IF NOT EXISTS idx_audit_ts ON audit_log(ts);
-- v0.4.0: DNS rewrites, per-subscriber content policy, named clients.
CREATE TABLE IF NOT EXISTS rewrites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT NOT NULL,
    answer TEXT NOT NULL,
    qtype TEXT NOT NULL DEFAULT 'A',
    enabled INTEGER NOT NULL DEFAULT 1,
    note TEXT,
    created_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rewrites_domain ON rewrites(domain);
CREATE TABLE IF NOT EXISTS subscriber_policies (
    subscriber_id INTEGER PRIMARY KEY
        REFERENCES subscribers(id) ON DELETE CASCADE,
    block_categories TEXT NOT NULL DEFAULT '[]',
    safe_search INTEGER NOT NULL DEFAULT 0,
    custom_block TEXT NOT NULL DEFAULT '[]',
    custom_allow TEXT NOT NULL DEFAULT '[]',
    updated_at REAL
);
-- v0.7.0: in-panel alert/event center.
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts REAL NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL,
    detail TEXT, read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_alerts_ts ON alerts(ts);
CREATE TABLE IF NOT EXISTS client_names (
    ip TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    updated_at REAL NOT NULL
);
"""

OLD_PRIVATE_CIDRS = "127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,::1/128"
PUBLIC_CIDRS = "0.0.0.0/0,::/0"
DEFAULT_BLOCKLIST_URL = (
    "https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts")

DEFAULT_SETTINGS = {
    "upstreams": "1.1.1.1,8.8.8.8",
    # v0.2.0: the server is a public DNS server by default. Abuse is
    # contained by per-IP rate limits, ANY refusal and UDP truncation
    # (see resolver.py); admins can restrict allowed_cidrs in Settings.
    "allowed_cidrs": PUBLIC_CIDRS,
    "blocklist_enabled": "1",
    "block_response": "nxdomain",  # or "zero"
    "log_retention": "20000",
    "doh_public": "1",
    "dot_enabled": "1",
    "rate_limit_qps": "50",
    "rate_limit_burst": "100",
    "cache_size": "5000",
    "cache_max_entries": "5000",
    "cache_enabled": "1",
    "cache_min_ttl": "0",
    "cache_max_ttl": "3600",
    "blocklist_urls": DEFAULT_BLOCKLIST_URL,
    "blocklist_refresh_hours": "24",
    "blocklist_last_update": "",
    # v0.3.0: access mode + SmartDNS/SNI toggles. Default stays public
    # (v0.2.0 behaviour); the owner can switch to whitelist in the panel.
    # smart_cat_<key> defaults live in app/smartdns.py CATEGORIES.
    "access_mode": "public",
    "smartdns_enabled": "1",
    "sni_proxy_enabled": "1",
    "downloads_via_proxy": "0",
    # v0.4.0: alert webhook + day-based log retention (0 = keep forever).
    "alert_webhook_url": "",
    "log_retention_days": "30",
    # v0.7.0: portal branding/announcement + scheduled auto-backup.
    "portal_title": "",
    "portal_announcement": "",
    "auto_backup_hours": "24",
    "auto_backup_keep": "7",
}

DEFAULT_PROFILES = [
    ("Gaming", "1.1.1.1,1.0.0.1", 0, 1),
    ("Family", "1.1.1.1,8.8.8.8", 1, 1),
    ("General", "1.1.1.1,8.8.8.8", 0, 1),
]


class Database:
    def __init__(self, path):
        self.path = path
        self._local = threading.local()
        self._log_lock = threading.Lock()
        self._log_counter = 0
        if path != ":memory:":
            os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        self.init_schema()

    def conn(self):
        conn = getattr(self._local, "conn", None)
        if conn is None:
            if self.path == ":memory:":
                # Shared-cache memory DB so thread-local connections
                # all see the same database.
                conn = sqlite3.connect(
                    "file:giksdns-mem?mode=memory&cache=shared",
                    uri=True, timeout=10)
            else:
                conn = sqlite3.connect(self.path, timeout=10)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys=ON")
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA busy_timeout=10000")
            self._local.conn = conn
        return conn

    # Columns added after v0.1.x: (table, column, DDL type/default)
    _ADDED_COLUMNS = [
        ("query_log", "protocol", "TEXT NOT NULL DEFAULT 'udp'"),
        ("resolver_clients", "name", "TEXT"),
        ("resolver_clients", "enabled", "INTEGER NOT NULL DEFAULT 1"),
        ("resolver_clients", "rate_limit_qps", "REAL"),
        ("resolver_clients", "note", "TEXT"),
        # v0.6.0 per-subscriber traffic quota.
        ("subscribers", "traffic_limit_gb", "REAL NOT NULL DEFAULT 0"),
        ("subscribers", "traffic_period_days",
         "INTEGER NOT NULL DEFAULT 30"),
        ("subscribers", "traffic_reset_at", "REAL NOT NULL DEFAULT 0"),
        ("subscribers", "traffic_alerted_at", "REAL NOT NULL DEFAULT 0"),
        ("subscribers", "traffic_warned_at", "REAL NOT NULL DEFAULT 0"),
        ("zones", "serial", "INTEGER NOT NULL DEFAULT 2026010101"),
        ("users", "totp_last_counter", "INTEGER NOT NULL DEFAULT -1"),
        ("api_keys", "expires_at", "REAL"),
        # v0.7.0 session listing (ip / user-agent captured at login).
        ("sessions", "ip", "TEXT"),
        ("sessions", "user_agent", "TEXT"),
    ]

    def init_schema(self):
        conn = self.conn()
        # Snapshot pre-existing settings BEFORE defaults are inserted, so the
        # one-time public-resolver migration can tell a fresh install from an
        # upgrade and can respect admin-customised values.
        existing = {}
        try:
            existing = {r["key"]: r["value"] for r in
                        conn.execute("SELECT key,value FROM settings").fetchall()}
        except Exception:
            existing = {}
        conn.executescript(SCHEMA)
        for table, column, ddl in self._ADDED_COLUMNS:
            cols = {r[1] for r in conn.execute(f"PRAGMA table_info({table})")}
            if column not in cols:
                try:
                    conn.execute(
                        f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")
                except sqlite3.OperationalError:
                    pass  # concurrent init added it first
        try:
            conn.execute(
                "DELETE FROM subscriber_ips WHERE id NOT IN"
                " (SELECT MIN(id) FROM subscriber_ips GROUP BY ip)")
            conn.execute(
                "CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriber_ips_ip_unique"
                " ON subscriber_ips(ip)")
        except Exception:
            pass
        for key, value in DEFAULT_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)", (key, value))
        for name, upstreams, ads, malware in DEFAULT_PROFILES:
            conn.execute(
                "INSERT OR IGNORE INTO profiles(name,upstreams,block_ads,block_malware)"
                " VALUES(?,?,?,?)", (name, upstreams, ads, malware))
        # One-time migration to the public-by-default resolver (v0.2.0).
        # Only installs still on the exact old private-only default are
        # switched; a customised allowed_cidrs is respected. The flag makes
        # sure later admin changes are never overridden again.
        if "public_resolver_migrated" not in existing:
            if existing.get("allowed_cidrs") == OLD_PRIVATE_CIDRS:
                for key, value in (("allowed_cidrs", PUBLIC_CIDRS),
                                   ("doh_public", "1"), ("dot_enabled", "1")):
                    conn.execute(
                        "INSERT INTO settings(key,value) VALUES(?,?)"
                        " ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                        (key, value))
            conn.execute(
                "INSERT OR IGNORE INTO settings(key,value)"
                " VALUES('public_resolver_migrated','1')")
        conn.commit()

    # -- generic helpers -----------------------------------------------------
    def query(self, sql, params=()):
        return [dict(r) for r in self.conn().execute(sql, params).fetchall()]

    def query_one(self, sql, params=()):
        row = self.conn().execute(sql, params).fetchone()
        return dict(row) if row else None

    def execute(self, sql, params=()):
        conn = self.conn()
        try:
            cur = conn.execute(sql, params)
            conn.commit()
            return cur.lastrowid
        except Exception:
            # A failed write must not leave this connection holding the
            # SQLite write lock for the next pooled request.
            conn.rollback()
            raise

    def execute_count(self, sql, params=()):
        """Execute and return affected row count (conditional updates)."""
        conn = self.conn()
        try:
            cur = conn.execute(sql, params)
            conn.commit()
            return cur.rowcount or 0
        except Exception:
            conn.rollback()
            raise

    def bump_serial(self, zone_id):
        """Advance a zone SOA serial (wraps inside 32 bits)."""
        if zone_id is None:
            return
        try:
            self.execute(
                "UPDATE zones SET serial=CASE WHEN serial>=4294967295"
                " THEN 1 ELSE serial+1 END WHERE id=?", (zone_id,))
        except Exception:
            pass  # serial is advisory; never fail the record write

    # -- settings ------------------------------------------------------------
    def get_setting(self, key, default=None):
        row = self.query_one("SELECT value FROM settings WHERE key=?", (key,))
        return row["value"] if row else default

    def set_setting(self, key, value):
        self.execute(
            "INSERT INTO settings(key,value) VALUES(?,?)"
            " ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (key, str(value)))

    def all_settings(self):
        return {r["key"]: r["value"] for r in self.query("SELECT key,value FROM settings")}

    # -- audit / query log ---------------------------------------------------
    def audit(self, user, action, details="", ip=""):
        self.execute(
            "INSERT INTO audit_log(ts,user_id,username,action,details,ip) VALUES(?,?,?,?,?,?)",
            (time.time(), user["id"] if user else None,
             user["username"] if user else "system", action, details, ip))

    def log_query(self, client_ip, qname, qtype, result, latency_ms, blocked=0, cache_hit=0, protocol='udp'):
        try:
            self.execute(
                "INSERT INTO query_log(ts,client_ip,qname,qtype,result,latency_ms,blocked,cache_hit,protocol)"
                " VALUES(?,?,?,?,?,?,?,?,?)",
                (time.time(), client_ip, qname, qtype, result, latency_ms, blocked, cache_hit, protocol))
            try:
                retention = int(float(
                    self.get_setting("log_retention", "20000") or 20000))
            except (TypeError, ValueError, OverflowError):
                retention = 20000
            with self._log_lock:
                self._log_counter += 1
                counter = self._log_counter
            if retention > 0 and counter % 500 == 0:
                self.execute(
                    "DELETE FROM query_log WHERE id NOT IN"
                    " (SELECT id FROM query_log ORDER BY id DESC LIMIT ?)", (retention,))
        except Exception:
            pass  # logging must never break DNS answers

    # -- log retention (v0.4.0) ---------------------------------------------
    def prune_old_logs(self, days=None):
        """Delete query/sni/audit rows older than log_retention_days.

        0 (or negative) keeps everything forever. Returns per-table
        deleted counts. Safe to call any time; never raises on bad input.
        """
        if days is None:
            try:
                raw_days = float(self.get_setting("log_retention_days", "30")
                                 or 30)
                days = int(raw_days) if math.isfinite(raw_days) else 30
            except (TypeError, ValueError, OverflowError):
                days = 30
        counts = {"query_log": 0, "sni_log": 0, "audit_log": 0,
                  "health_history": 0}
        conn = self.conn()
        try:
            conn.execute("DELETE FROM sessions WHERE expires_at<?",
                         (time.time(),))
            conn.execute("DELETE FROM portal_sessions WHERE expires_at<?",
                         (time.time(),))
            conn.commit()
        except Exception:
            conn.rollback()
        if days <= 0:
            return counts
        try:
            conn.execute("DELETE FROM alerts WHERE ts<? AND read=1",
                         (time.time() - days * 86400,))
            conn.commit()
        except Exception:
            conn.rollback()
        cutoff = time.time() - days * 86400
        try:
            for table in counts:
                cur = conn.execute(
                    f"DELETE FROM {table} WHERE ts<?", (cutoff,))
                counts[table] = cur.rowcount or 0
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        return counts

    @staticmethod
    def _validate_password_hash(value):
        parts = str(value or "").split("$")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            raise ValueError("backup contains an invalid password hash")
        try:
            iterations = int(parts[1])
        except ValueError:
            raise ValueError("backup contains an invalid password hash")
        if not 1000 <= iterations <= 2000000 or len(parts[2]) > 128 \
                or len(parts[3]) > 256:
            raise ValueError("backup contains an invalid password hash")

    # -- backup --------------------------------------------------------------
    BACKUP_TABLES = [
        "users", "zones", "records", "settings", "game_servers", "ddns_hosts",
        "profiles", "resolver_clients", "blocklist_custom", "api_keys",
        "subscribers", "subscriber_ips", "smart_domains",
        "rewrites", "subscriber_policies", "client_names",
    ]

    def export_backup(self):
        data = {"format": "giksdns-backup", "version": 1, "exported_at": time.time()}
        for table in self.BACKUP_TABLES:
            data[table] = self.query(f"SELECT * FROM {table}")
        # Never export the CSRF/session secret in a downloadable backup.
        data["settings"] = [r for r in data["settings"]
                            if r.get("key") != "server_secret"]
        return data

    def import_backup(self, data):  # noqa: C901 - linear restore steps
        if not isinstance(data, dict) or data.get("format") != "giksdns-backup":
            raise ValueError("invalid backup format")
        version = data.get("version")
        if version is not None and version != 1:
            raise ValueError("unsupported backup version")
        # A partial file must not wipe the install: core tables and at
        # least one admin-capable user row are required.
        for required in ("users", "settings", "zones", "records"):
            if not isinstance(data.get(required), list):
                raise ValueError(f"backup is missing {required}")
        if not data["users"]:
            raise ValueError("backup contains no users")
        if not any(isinstance(r, dict) and r.get("role") == "admin"
                   for r in data["users"]):
            raise ValueError("backup contains no admin user")
        for row in data["users"]:
            if not isinstance(row, dict) \
                    or row.get("role") not in ("admin", "operator", "viewer"):
                raise ValueError("backup contains an invalid user role")
            self._validate_password_hash(row.get("password_hash"))
        for table in self.BACKUP_TABLES:
            rows = data.get(table)
            if rows is None:
                continue
            if not isinstance(rows, list) or len(rows) > 500000:
                raise ValueError(f"backup table {table} is invalid")
            for row in rows:
                if not isinstance(row, dict):
                    raise ValueError("invalid backup row")
                for value in row.values():
                    if isinstance(value, float) and not math.isfinite(value):
                        raise ValueError("backup contains non-finite numbers")
                    if isinstance(value, str) and len(value) > 100000:
                        raise ValueError("backup value too large")
        for row in data.get("subscribers") or []:
            self._validate_password_hash(row.get("password_hash"))
        for row in data.get("settings") or []:
            if not isinstance(row.get("key"), str) \
                    or not isinstance(row.get("value"), str) \
                    or len(row["key"]) > 128:
                raise ValueError("backup contains invalid settings")
        # Preserve this install's secret across a restore, otherwise
        # every live session's CSRF token breaks (see main.build_app).
        existing_secret = self.get_setting("server_secret")
        # Deleting users/subscribers cascades into sessions, so a restore
        # used to log everyone out mid-click. Snapshot live sessions and
        # put back the ones whose account still exists after the import.
        saved_sessions = self.query("SELECT * FROM sessions")
        saved_portal_sessions = self.query("SELECT * FROM portal_sessions")
        # Identity snapshot: a session is only restored when the same
        # account (username + password hash) still owns that id, so a
        # restore can never hand a session to a different person.
        old_users = {r["id"]: (r["username"], r["password_hash"])
                     for r in self.query(
                         "SELECT id,username,password_hash FROM users")}
        old_subs = {r["id"]: (r["username"], r["password_hash"])
                    for r in self.query(
                        "SELECT id,username,password_hash FROM subscribers")}
        conn = self.conn()
        try:
            conn.execute("BEGIN")
            for table in reversed(self.BACKUP_TABLES):
                conn.execute(f"DELETE FROM {table}")
            for table in self.BACKUP_TABLES:
                rows = data.get(table) or []
                allowed = {r[1] for r in conn.execute(
                    f"PRAGMA table_info({table})").fetchall()}
                for row in rows:
                    if not isinstance(row, dict):
                        raise ValueError("invalid backup row")
                    cols = [c for c in row.keys() if c in allowed]
                    if not cols:
                        continue
                    placeholders = ",".join("?" * len(cols))
                    conn.execute(
                        f"INSERT INTO {table}({','.join(cols)}) VALUES({placeholders})",
                        [row[c] for c in cols])
            conn.commit()
        except ValueError:
            conn.rollback()
            raise
        except Exception as err:
            conn.rollback()
            raise ValueError(f"backup restore failed: {err}") from err
        self.init_schema()
        if existing_secret:
            self.set_setting("server_secret", existing_secret)
        for row in saved_sessions:
            current = self.query_one(
                "SELECT username,password_hash FROM users WHERE id=?",
                (row["user_id"],))
            if current and old_users.get(row["user_id"]) == (
                    current["username"], current["password_hash"]):
                self.execute(
                    "INSERT OR IGNORE INTO sessions"
                    "(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)",
                    (row["token_hash"], row["user_id"], row["expires_at"],
                     row["created_at"]))
        for row in saved_portal_sessions:
            current = self.query_one(
                "SELECT username,password_hash FROM subscribers WHERE id=?",
                (row["subscriber_id"],))
            if current and old_subs.get(row["subscriber_id"]) == (
                    current["username"], current["password_hash"]):
                self.execute(
                    "INSERT OR IGNORE INTO portal_sessions"
                    "(token_hash,subscriber_id,expires_at) VALUES(?,?,?)",
                    (row["token_hash"], row["subscriber_id"],
                     row["expires_at"]))


def start_log_pruner(db, interval=3600):
    """Hourly background prune of old logs (v0.4.0). Never fatal."""
    stop = threading.Event()

    def loop():
        first = True
        while not stop.wait(60 if first else interval):
            first = False
            try:
                db.prune_old_logs()
            except Exception:
                pass  # retention must never take the server down

    thread = threading.Thread(target=loop, daemon=True, name="log-prune")
    thread.start()
    return stop


# -- scheduled auto-backup (v0.7.0) ------------------------------------------
def auto_backup_dir(db):
    """Directory for scheduled backups: ``backups/`` beside the DB file
    (in Docker that is /data/backups). For :memory: use ./backups."""
    if db.path == ":memory:":
        return os.path.join(os.getcwd(), "backups")
    return os.path.join(os.path.dirname(os.path.abspath(db.path)), "backups")


def list_auto_backups(db):
    directory = auto_backup_dir(db)
    items = []
    try:
        names = os.listdir(directory)
    except OSError:
        return items
    for name in names:
        if not (name.startswith("giksdns-auto-") and name.endswith(".json")):
            continue
        path = os.path.join(directory, name)
        try:
            stat = os.stat(path)
        except OSError:
            continue
        if os.path.isfile(path):
            items.append({"name": name, "size": stat.st_size,
                          "created_at": stat.st_mtime})
    items.sort(key=lambda item: item["created_at"], reverse=True)
    return items


def run_auto_backup(db):
    """Write one JSON backup now and prune to auto_backup_keep files.

    Returns the created file's {name,size,created_at}. Atomic-ish:
    write to a temp name in the same directory, then os.replace.
    """
    directory = auto_backup_dir(db)
    os.makedirs(directory, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S", time.localtime())
    name = f"giksdns-auto-{stamp}-{int(time.time() * 1000) % 1000:03d}.json"
    path = os.path.join(directory, name)
    tmp_path = path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as fh:
        json.dump(db.export_backup(), fh, ensure_ascii=False)
    try:
        os.chmod(tmp_path, 0o600)  # contains password hashes
    except OSError:
        pass
    os.replace(tmp_path, path)
    try:
        keep = int(float(db.get_setting("auto_backup_keep", "7") or 7))
    except (TypeError, ValueError, OverflowError):
        keep = 7
    keep = max(1, min(keep, 100))
    for old in list_auto_backups(db)[keep:]:
        try:
            os.remove(os.path.join(directory, old["name"]))
        except OSError:
            pass
    stat = os.stat(path)
    return {"name": name, "size": stat.st_size, "created_at": stat.st_mtime}


def start_auto_backup(db, interval=60):
    """Background scheduled backup (v0.7.0). Checks every minute;
    runs when auto_backup_hours (>0) has elapsed since the newest
    auto-backup file (or since start when none exists yet and the
    interval is already due relative to the last run stamp).
    Never fatal."""
    stop = threading.Event()

    def due():
        try:
            hours = float(db.get_setting("auto_backup_hours", "24") or 0)
        except (TypeError, ValueError, OverflowError):
            hours = 24
        if not math.isfinite(hours) or hours <= 0:
            return False
        existing = list_auto_backups(db)
        if not existing:
            # First run happens one interval after enabling unless a
            # manual run already created a file; stamp the start so a
            # fresh install does not back up every restart. If the
            # stamp is old (server was off), run now.
            try:
                stamp = float(db.get_setting("auto_backup_last", "") or 0)
            except (TypeError, ValueError, OverflowError):
                stamp = 0
            if not stamp:
                db.set_setting("auto_backup_last", str(time.time()))
                return False
            return time.time() - stamp >= hours * 3600
        return time.time() - existing[0]["created_at"] >= hours * 3600

    def loop():
        while not stop.wait(interval):
            try:
                if due():
                    run_auto_backup(db)
                    db.set_setting("auto_backup_last", str(time.time()))
            except Exception:
                pass  # backup must never take the server down

    thread = threading.Thread(target=loop, daemon=True, name="auto-backup")
    thread.start()
    return stop
