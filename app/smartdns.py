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
import os
import threading
import time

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
        return (os.environ.get("GIKSDNS_PANEL_DOMAIN")
                or os.environ.get("PANEL_DOMAIN") or "").strip().lower()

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
        if _suffix_match(domain, self.custom_domains()):
            return "custom"
        downloads = _BY_KEY["downloads"][4]
        if _suffix_match(domain, set(downloads)):
            if self.category_enabled("downloads") and self.downloads_via_proxy():
                return "downloads"
            return None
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
                " ON s.id = si.subscriber_id WHERE si.ip=?", (ip,))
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
