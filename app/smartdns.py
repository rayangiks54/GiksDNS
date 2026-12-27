"""SmartDNS: category catalog + client authorization (v0.3.0).

Concept (original implementation): for *authorized* clients (registered
subscriber IPs, enabled resolver-client CIDRs, localhost), DNS answers for
selected "smart" domains point at this server's public IP, and the SNI
proxy (app/sni_proxy.py) relays the resulting TCP 80/443 connections to
the real origin. Everyone else gets ordinary resolver answers.

Category toggles live in settings as smart_cat_<key>=0/1. The downloads
category is additionally gated by the downloads_via_proxy setting, and a
downloads match wins over other categories so the gate cannot be bypassed
through an overlapping parent domain.
"""
import ipaddress
import math
import os
import threading
import time

from . import alerts

# v0.6.0 traffic quota. 1 GB here = 1024**3 bytes (GiB), matching how
# panel users read "GB" limits. Usage counts routed SNI-relay bytes only
# (bytes_up + bytes_down in sni_log); plain DNS answers are not metered.
GB_BYTES = 1024 ** 3
QUOTA_CACHE_SECONDS = 10

# key, name_fa, name_en, default_enabled, domains (suffix-matched)
CATEGORIES = [
    ("gaming", "گیمینگ", "Gaming", True, (
        "steampowered.com", "steamcommunity.com", "steamgames.com",
        "epicgames.com", "epicgames.dev", "riotgames.com",
        "leagueoflegends.com", "playvalorant.com", "valorant.com",
        "ea.com", "origin.com", "ubisoft.com", "ubi.com",
        "battle.net", "blizzard.com", "minecraft.net", "mojang.com",
        "roblox.com", "rbxcdn.com", "fortnite.com", "pubg.com",
        "pubgmobile.com", "activision.com", "callofduty.com",
        "rockstargames.com", "gog.com", "faceit.com", "esea.net",
        # Dead by Daylight (Behaviour Interactive): game backend API,
        # site/store, BHVR account, anti-cheat.
        "bhvrdbd.com", "deadbydaylight.com", "bhvr.com",
        "behaviourinteractive.com", "easyanticheat.net",
    )),
    ("playstation_xbox", "پلی‌استیشن و ایکس‌باکس", "PlayStation & Xbox", True, (
        "playstation.com", "playstation.net", "playstationnetwork.com",
        "sonyentertainmentnetwork.com", "xbox.com", "xboxlive.com",
        "nintendo.com", "nintendo.net", "nintendo.co.jp",
    )),
    ("discord_twitch", "دیسکورد و توییچ", "Discord & Twitch", True, (
        "discord.com", "discord.gg", "discordapp.com", "discordapp.net",
        "discord.media", "discordcdn.com", "twitch.tv", "twitchcdn.net",
        "jtvnw.net", "ttvnw.net", "twitchsvc.net",
    )),
    ("music_video", "موزیک و ویدیو", "Music & Video", True, (
        "spotify.com", "scdn.co", "spotifycdn.com", "netflix.com",
        "nflxvideo.net", "nflximg.net", "nflxext.com", "youtube.com",
        "ytimg.com", "googlevideo.com", "soundcloud.com", "sndcdn.com",
        "deezer.com", "tidal.com", "vimeo.com", "vimeocdn.com",
        "dailymotion.com", "dmcdn.net",
    )),
    ("ai", "هوش مصنوعی", "AI", True, (
        "openai.com", "chatgpt.com", "oaistatic.com", "oaiusercontent.com",
        "anthropic.com", "claude.ai", "claude.com", "gemini.google.com",
        "ai.google.dev", "aistudio.google.com", "huggingface.co", "hf.co",
        "perplexity.ai", "midjourney.com", "stability.ai", "replicate.com",
        "groq.com", "x.ai", "deepseek.com", "mistral.ai", "cohere.com",
        "character.ai", "poe.com",
    )),
    ("developer", "برنامه‌نویسی", "Developer", True, (
        "github.com", "githubusercontent.com", "githubassets.com",
        "github.io", "docker.com", "docker.io", "npmjs.com", "npmjs.org",
        "pypi.org", "pythonhosted.org", "gitlab.com", "bitbucket.org",
        "stackoverflow.com", "stackexchange.com", "mozilla.org",
        "jetbrains.com", "vscode.dev", "visualstudio.com", "nuget.org",
        "crates.io", "rubygems.org", "packagist.org", "maven.org",
        "apache.org", "kubernetes.io", "terraform.io", "hashicorp.com",
        "golang.org", "go.dev", "rust-lang.org", "nodejs.org",
    )),
    ("social", "شبکه‌های اجتماعی", "Social", True, (
        "x.com", "twitter.com", "twimg.com", "instagram.com",
        "cdninstagram.com", "facebook.com", "fbcdn.net", "fb.com",
        "threads.net", "telegram.org", "t.me", "whatsapp.com",
        "whatsapp.net", "reddit.com", "redd.it", "redditmedia.com",
        "linkedin.com", "licdn.com", "pinterest.com", "pinimg.com",
        "snapchat.com", "sc-cdn.net", "tiktok.com", "tiktokcdn.com",
        "tiktokv.com",
    )),
    ("google_services", "سرویس‌های گوگل", "Google Services", True, (
        "google.com", "googleapis.com", "gstatic.com",
        "googleusercontent.com", "gmail.com", "googlemail.com",
        "google.dev", "android.com", "ggpht.com", "google-analytics.com",
        "googletagmanager.com", "googleadservices.com", "withgoogle.com",
        "web.dev", "chrome.com",
    )),
    ("downloads", "دانلود بازی و آپدیت", "Game Downloads & Updates", False, (
        "steamcontent.com", "steamserver.net", "cdn.steampowered.com",
        "content.steampowered.com", "client-download.steampowered.com",
        "download-akamai.steampowered.com",
        "epicgames-download1.akamaized.net",
        "epicgames-download2.akamaized.net", "download.epicgames.com",
        "dl.playstation.net", "download.playstation.net",
        "xvcf1.xboxlive.com", "assets1.xboxlive.com",
        "dlassets.xboxlive.com", "delivery.mp.microsoft.com",
        "download.microsoft.com",
    )),
]

CATEGORY_KEYS = [c[0] for c in CATEGORIES]
_BY_KEY = {c[0]: c for c in CATEGORIES}


def _suffix_match(domain, domain_set):
    domain = (domain or "").rstrip(".").lower()
    if not domain:
        return False
    parts = domain.split(".")
    for i in range(len(parts)):
        if ".".join(parts[i:]) in domain_set:
            return True
    return False


def normalize_ip(value):
    try:
        return str(ipaddress.ip_address((value or "").strip()))
    except ValueError:
        return None


def is_localhost(client_ip):
    ip = normalize_ip(client_ip)
    if ip is None:
        return False
    addr = ipaddress.ip_address(ip)
    return addr.is_loopback


class SmartDNS:
    """Settings/catalog/authorization helper shared by resolver, API, SNI."""

    def __init__(self, db):
        self.db = db
        self._custom_cache = None  # (loaded_at, set_of_domains)
        self._custom_lock = threading.Lock()
        self._quota_cache = {}  # client_ip -> (loaded_at, quota dict|None)
        self._quota_lock = threading.Lock()
        self._inflight = {}  # subscriber_id -> bytes in active relays
        self._inflight_lock = threading.Lock()

    # -- settings ------------------------------------------------------------
    def _flag(self, key, default=True):
        value = self.db.get_setting(key, None)
        if value is None:
            return default
        return str(value) == "1"

    def access_mode(self):
        mode = (self.db.get_setting("access_mode", "public") or "public").lower()
        return mode if mode in ("public", "whitelist") else "public"

    def smartdns_enabled(self):
        return self._flag("smartdns_enabled", True)

    def sni_proxy_enabled(self):
        return self._flag("sni_proxy_enabled", True)

    def downloads_via_proxy(self):
        return self._flag("downloads_via_proxy", False)

    def category_enabled(self, key):
        entry = _BY_KEY.get(key)
        if entry is None:
            return False
        return self._flag(f"smart_cat_{key}", entry[3])

    def panel_domain(self):
        raw = (os.environ.get("GIKSDNS_PANEL_DOMAIN")
               or os.environ.get("PANEL_DOMAIN") or "").strip().lower()
        raw = raw.rstrip(".")
        try:
            return raw.encode("idna").decode("ascii") if raw else ""
        except (UnicodeError, ValueError):
            return raw

    def public_ip(self):
        raw = (os.environ.get("GIKSDNS_PUBLIC_IP")
               or self.db.get_setting("public_ip", "") or "").strip()
        ip = normalize_ip(raw)
        if ip is None:
            return None
        # Smart answers are A records, so only an IPv4 public IP works.
        return ip if ipaddress.ip_address(ip).version == 4 else None

    # -- domain matching -------------------------------------------------------
    def custom_domains(self):
        with self._custom_lock:
            cached = self._custom_cache
            if cached and time.time() - cached[0] < 5:
                return cached[1]
            try:
                domains = {r["domain"] for r in self.db.query(
                    "SELECT domain FROM smart_domains WHERE enabled=1")}
            except Exception:
                domains = set()
            self._custom_cache = (time.time(), domains)
            return domains

    def invalidate_custom(self):
        with self._custom_lock:
            self._custom_cache = None

    def match(self, domain):
        """Return category key / 'custom' if domain is smart-routed, else None.

        Downloads matches take precedence: when downloads_via_proxy is off
        they are NOT smart even if another enabled category also matches
        (e.g. download.epicgames.com under gaming's epicgames.com).
        A custom smart domain always wins.
        """
        domain = (domain or "").rstrip(".").lower()
        if not domain or domain == self.panel_domain():
            return None
        # Downloads gate first: a custom parent (steampowered.com) must
        # not pull download hosts through the proxy when the gate is off.
        downloads = _BY_KEY["downloads"][4]
        if _suffix_match(domain, set(downloads)):
            if self.category_enabled("downloads") and self.downloads_via_proxy():
                return "downloads"
            return None
        if _suffix_match(domain, self.custom_domains()):
            return "custom"
        for key, _fa, _en, _default, domains in CATEGORIES:
            if key == "downloads":
                continue
            if self.category_enabled(key) and _suffix_match(domain, set(domains)):
                return key
        return None

    def is_smart_domain(self, domain):
        return self.match(domain) is not None

    # -- client authorization ----------------------------------------------------
    def subscriber_for_ip(self, client_ip):
        ip = normalize_ip(client_ip)
        if ip is None:
            return None
        try:
            row = self.db.query_one(
                "SELECT s.*, si.id AS ip_id, si.last_seen AS ip_last_seen"
                " FROM subscriber_ips si JOIN subscribers s"
                " ON s.id = si.subscriber_id WHERE si.ip=?"
                " AND s.enabled=1"
                " AND (s.expires_at IS NULL OR s.expires_at>?)"
                " ORDER BY si.id LIMIT 1", (ip, time.time()))
        except Exception:
            return None
        if not row or not row.get("enabled"):
            return None
        expires = row.get("expires_at")
        if expires and expires <= time.time():
            return None
        # Throttled last-seen touch (at most once a minute per IP).
        last = row.get("ip_last_seen") or 0
        if time.time() - last > 60:
            try:
                self.db.execute(
                    "UPDATE subscriber_ips SET last_seen=? WHERE id=?",
                    (time.time(), row["ip_id"]))
            except Exception:
                pass
        return row

    def _resolver_client_authorized(self, client_ip):
        ip = normalize_ip(client_ip)
        if ip is None:
            return False
        addr = ipaddress.ip_address(ip)
        best, best_len = None, -1
        try:
            rules = self.db.query("SELECT * FROM resolver_clients")
        except Exception:
            return False
        for rule in rules:
            try:
                net = ipaddress.ip_network(rule["cidr"], strict=False)
            except (ValueError, KeyError):
                continue
            if net.prefixlen == 0:
                continue  # a catch-all rule must not whitelist everyone
            if addr.version == net.version and addr in net \
                    and net.prefixlen > best_len:
                best, best_len = rule, net.prefixlen
        return bool(best) and bool(best.get("enabled", 1))

    def is_authorized_client(self, client_ip):
        """Registered subscriber IP, enabled resolver-client CIDR, localhost."""
        if is_localhost(client_ip):
            return True
        if self.subscriber_for_ip(client_ip) is not None:
            return True
        return self._resolver_client_authorized(client_ip)

    def whitelist_allowed(self, client_ip):
        return self.is_authorized_client(client_ip)


    # -- traffic quota (v0.6.0) ------------------------------------------------
    @staticmethod
    def _quota_numbers(row):
        """(limit_gb, period_days, reset_at) sanitised from a subscriber row."""
        try:
            limit_gb = float((row or {}).get("traffic_limit_gb") or 0)
        except (TypeError, ValueError):
            limit_gb = 0.0
        if not math.isfinite(limit_gb) or limit_gb < 0:
            limit_gb = 0.0
        try:
            period_days = int((row or {}).get("traffic_period_days") or 30)
        except (TypeError, ValueError):
            period_days = 30
        period_days = max(1, min(period_days, 365))
        try:
            reset_at = float((row or {}).get("traffic_reset_at") or 0)
        except (TypeError, ValueError):
            reset_at = 0.0
        return limit_gb, period_days, reset_at

    def traffic_window_start(self, row, now=None):
        _limit, period_days, reset_at = self._quota_numbers(row)
        now = time.time() if now is None else now
        return max(now - period_days * 86400, reset_at)

    def traffic_used_bytes(self, subscriber_id, row, now=None):
        """Routed bytes for the subscriber's registered IPs in the window."""
        since = self.traffic_window_start(row, now)
        try:
            found = self.db.query_one(
                "SELECT COALESCE(SUM(n.bytes_up + n.bytes_down),0) b"
                " FROM sni_log n JOIN subscriber_ips si"
                " ON si.id = (SELECT MIN(si2.id) FROM subscriber_ips si2"
                "             WHERE si2.ip = n.client_ip)"
                " WHERE si.subscriber_id=? AND n.ts>=?",
                (subscriber_id, since))
            return int(found["b"]) if found else 0
        except Exception:
            return 0

    def quota_view(self, row, now=None, used_bytes=None):
        """Quota fields for API rows / portal. Fires 80%/100% alerts once
        per period when a crossing is first observed."""
        limit_gb, period_days, reset_at = self._quota_numbers(row)
        if used_bytes is None:
            used_bytes = self.traffic_used_bytes(row["id"], row, now)
        used_bytes = int(used_bytes or 0)
        if limit_gb <= 0:
            return {
                "traffic_limit_gb": 0,
                "traffic_period_days": period_days,
                "traffic_reset_at": reset_at,
                "traffic_used_bytes": used_bytes,
                "traffic_remaining_bytes": None,
                "traffic_percent": None,
                "quota_exceeded": False,
            }
        limit_bytes = int(limit_gb * GB_BYTES)
        percent = round(100.0 * used_bytes / limit_bytes, 2) \
            if limit_bytes else 100.0
        exceeded = used_bytes >= limit_bytes
        self._quota_alerts(row, used_bytes, limit_bytes, percent, now)
        return {
            "traffic_limit_gb": limit_gb,
            "traffic_period_days": period_days,
            "traffic_reset_at": reset_at,
            "traffic_used_bytes": used_bytes,
            "traffic_remaining_bytes": max(0, limit_bytes - used_bytes),
            "traffic_percent": percent,
            "quota_exceeded": exceeded,
        }

    def _quota_alerts(self, row, used_bytes, limit_bytes, percent, now=None):
        """quota_warning at >=80%, quota_exceeded at >=100%, once per
        period each. The dedupe flag is claimed with a conditional
        UPDATE before sending, so concurrent observers cannot double-
        send. No webhook configured -> nothing claimed, so configuring
        one later in the period still gets the alert."""
        try:
            if percent < 80:
                return
            if not (self.db.get_setting("alert_webhook_url", "") or ""):
                return
            now = time.time() if now is None else now
            window_start = self.traffic_window_start(row, now)
            extra = {
                "username": row.get("username"),
                "subscriber_id": row.get("id"),
                "used_bytes": used_bytes,
                "limit_bytes": limit_bytes,
                "percent": percent,
            }
            if percent >= 100:
                claimed = self.db.execute_count(
                    "UPDATE subscribers SET traffic_alerted_at=?,"
                    " traffic_warned_at=? WHERE id=?"
                    " AND traffic_alerted_at<?",
                    (now, now, row["id"], window_start))
                if claimed:
                    alerts.send_alert(
                        self.db, "quota_exceeded",
                        f"GiksDNS: subscriber {row.get('username')} used up "
                        f"their traffic quota ({percent:.0f}%)", extra)
            else:
                claimed = self.db.execute_count(
                    "UPDATE subscribers SET traffic_warned_at=?"
                    " WHERE id=? AND traffic_warned_at<?",
                    (now, row["id"], window_start))
                if claimed:
                    alerts.send_alert(
                        self.db, "quota_warning",
                        f"GiksDNS: subscriber {row.get('username')} reached "
                        f"{percent:.0f}% of their traffic quota", extra)
        except Exception:
            pass  # alerts must never break DNS/relay/API paths

    def quota_for_client(self, client_ip):
        """Quota dict for a registered subscriber IP, else None.

        Cached ~10s per IP; the API invalidates on subscriber/IP/reset
        changes and the SNI proxy invalidates after each relay so usage
        (and alerts) stay fresh.
        """
        ip = normalize_ip(client_ip)
        if ip is None:
            return None
        with self._quota_lock:
            cached = self._quota_cache.get(ip)
            if cached and time.time() - cached[0] < QUOTA_CACHE_SECONDS:
                return cached[1]
        quota = None
        subscriber = self.subscriber_for_ip(ip)
        if subscriber is not None:
            view = self.quota_view(subscriber)
            limit_gb = view["traffic_limit_gb"]
            quota = dict(view)
            quota.update({
                "subscriber_id": subscriber["id"],
                "username": subscriber.get("username"),
                "traffic_limit_bytes": (int(limit_gb * GB_BYTES)
                                        if limit_gb > 0 else None),
            })
        with self._quota_lock:
            if len(self._quota_cache) > 10000:
                self._quota_cache.clear()
            self._quota_cache[ip] = (time.time(), quota)
        return quota

    def quota_exceeded_for_client(self, client_ip, extra_bytes=0):
        """True when this IP's subscriber is at/over quota.

        extra_bytes counts in-flight relay bytes not yet in sni_log, so
        a long download can be cut mid-relay when it crosses the limit.
        Unlimited / non-subscriber clients are never exceeded.
        """
        quota = self.quota_for_client(client_ip)
        if not quota or quota["traffic_limit_bytes"] is None:
            return False
        inflight = self.quota_inflight(quota.get("subscriber_id"))
        return (quota["traffic_used_bytes"] + inflight
                + max(0, int(extra_bytes or 0))
                >= quota["traffic_limit_bytes"])

    def quota_remaining_for_client(self, client_ip, extra_bytes=0):
        """Bytes left before the limit (incl. in-flight extra), or None
        when unlimited / not a subscriber. May be <=0 when exceeded."""
        quota = self.quota_for_client(client_ip)
        if not quota or quota["traffic_limit_bytes"] is None:
            return None
        inflight = self.quota_inflight(quota.get("subscriber_id"))
        return (quota["traffic_limit_bytes"]
                - quota["traffic_used_bytes"] - inflight
                - max(0, int(extra_bytes or 0)))

    def quota_add_inflight(self, subscriber_id, delta):
        """Track bytes forwarded by active relays so concurrent relays
        for one subscriber share a single quota allowance."""
        if not subscriber_id:
            return 0
        with self._inflight_lock:
            total = max(0, self._inflight.get(subscriber_id, 0) + int(delta))
            if total:
                self._inflight[subscriber_id] = total
            else:
                self._inflight.pop(subscriber_id, None)
            return total

    def quota_inflight(self, subscriber_id):
        with self._inflight_lock:
            return self._inflight.get(subscriber_id, 0)

    def invalidate_quota(self, client_ip=None):
        with self._quota_lock:
            if client_ip is None:
                self._quota_cache.clear()
            else:
                self._quota_cache.pop(normalize_ip(client_ip) or client_ip,
                                      None)

    def top_traffic_users(self, days=30, limit=10):
        """[{username, subscriber_id, bytes}] by routed bytes, newest
        window. An IP registered to two subscribers counts once, for
        the first registration (same rule as live-log enrichment)."""
        since = time.time() - days * 86400
        try:
            return self.db.query(
                "SELECT s.username AS username, s.id AS subscriber_id,"
                " COALESCE(SUM(n.bytes_up + n.bytes_down),0) bytes"
                " FROM sni_log n"
                " JOIN subscriber_ips si ON si.id = ("
                "   SELECT MIN(si2.id) FROM subscriber_ips si2"
                "   WHERE si2.ip = n.client_ip)"
                " JOIN subscribers s ON s.id = si.subscriber_id"
                " WHERE n.ts>=? GROUP BY s.id, s.username"
                " ORDER BY bytes DESC LIMIT ?", (since, int(limit)))
        except Exception:
            return []

    # -- API views -----------------------------------------------------------------
    def settings_view(self):
        return {
            "access_mode": self.access_mode(),
            "smartdns_enabled": self.smartdns_enabled(),
            "sni_proxy_enabled": self.sni_proxy_enabled(),
            "downloads_via_proxy": self.downloads_via_proxy(),
        }

    def categories_view(self):
        view = []
        for key, name_fa, name_en, _default, domains in CATEGORIES:
            view.append({
                "key": key,
                "name_fa": name_fa,
                "name_en": name_en,
                "enabled": self.category_enabled(key),
                "domain_count": len(domains),
                "sample_domains": list(domains[:8]),
            })
        return view

    def stats(self):
        day_ago = time.time() - 86400
        try:
            row = self.db.query_one(
                "SELECT COUNT(*) c, COALESCE(SUM(bytes_up+bytes_down),0) b"
                " FROM sni_log WHERE ts>?", (day_ago,))
            top = self.db.query(
                "SELECT domain, COUNT(*) count,"
                " COALESCE(SUM(bytes_up+bytes_down),0) bytes"
                " FROM sni_log WHERE ts>? GROUP BY domain"
                " ORDER BY count DESC LIMIT 10", (day_ago,))
        except Exception:
            row, top = {"c": 0, "b": 0}, []
        return {
            "sni_connections_24h": row["c"],
            "sni_bytes_24h": row["b"],
            "top_sni_domains": top,
        }

    def smart_test_domain(self):
        custom = sorted(self.custom_domains())
        if custom:
            return custom[0]
        for key in ("ai", "gaming", "developer", "discord_twitch"):
            if self.category_enabled(key):
                sample = _BY_KEY[key][4][0]
                return "api.openai.com" if key == "ai" else sample
        return None
