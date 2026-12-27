"""Recursive resolver: cache, blocklist, upstream racing, anti-abuse.

v0.2.0 makes the installed server a public DNS server by default, so the
abuse controls live here: per-client-IP token-bucket rate limiting (with
per-client overrides), ANY refusal (in the engine), UDP truncation (in the
engine), negative caching, serve-stale, and a remotely refreshed blocklist.
"""
import ipaddress
import json
import math
import queue
import re
import secrets
import socket
import struct
import collections
import threading
import time
import urllib.request

from . import alerts, dns_wire
from .smartdns import SmartDNS

# Small built-in starter lists. Users extend them via custom allow/deny lists
# and the remotely refreshed blocklist (blocklist_urls setting).
ADS_DOMAINS = {
    "doubleclick.net", "googlesyndication.com", "googleadservices.com",
    "adservice.google.com", "ads.yahoo.com", "adnxs.com", "adsrvr.org",
    "scorecardresearch.com", "moatads.com", "outbrain.com", "taboola.com",
    "criteo.com", "smartadserver.com", "advertising.com", "adform.net",
}
MALWARE_DOMAINS = {
    "malware.testing.google.test", "testsafebrowsing.appspot.com",
    "phishing.example", "malware.example",
}

# Per-subscriber content-policy categories (v0.4.0). Curated starter
# suffix lists, honestly not exhaustive: they cover the best-known
# services in each category; admins extend them per subscriber with
# custom_block/custom_allow, and the global remote blocklist still
# applies on top for ads/malware.
POLICY_CATEGORIES = {
    "ads": ADS_DOMAINS | {
        "ads.google.com", "pagead2.googlesyndication.com", "admob.com",
        "amazon-adsystem.com", "adsystem.com", "doubleverify.com",
        "adsafeprotected.com", "serving-sys.com", "2mdn.net",
        "media.net", "mgid.com", "revcontent.com", "content.ad",
        "popads.net", "propellerads.com", "adsterra.com",
        "exoclick.com", "juicyads.com", "trafficjunky.com",
    },
    "gambling": {
        "bet365.com", "betway.com", "pokerstars.com", "888casino.com", "888poker.com",
        "williamhill.com", "ladbrokes.com", "coral.co.uk", "bwin.com",
        "unibet.com", "betfair.com", "paddypower.com", "skybet.com",
        "draftkings.com", "fanduel.com", "betmgm.com", "caesars.com",
        "stake.com", "rollbit.com", "bc.game", "1xbet.com",
        "22bet.com", "melbet.com", "mostbet.com", "pinup.com",
        "casino.com", "slots.com", "jackpotcity.com", "spinpalace.com",
    },
    "adult": {
        "pornhub.com", "xvideos.com", "xnxx.com", "xhamster.com",
        "redtube.com", "youporn.com", "tube8.com", "spankbang.com",
        "onlyfans.com", "fansly.com", "chaturbate.com",
        "livejasmin.com", "stripchat.com", "bongacams.com",
        "cam4.com", "myfreecams.com", "brazzers.com", "bangbros.com",
        "realitykings.com", "naughtyamerica.com", "adultfriendfinder.com",
        "ashleymadison.com", "fetlife.com", "literotica.com",
        "nhentai.net", "hanime.tv", "rule34.xxx", "e621.net",
    },
    "social": {
        "facebook.com", "fb.com", "fbcdn.net", "instagram.com",
        "cdninstagram.com", "x.com", "twitter.com", "twimg.com",
        "tiktok.com", "tiktokcdn.com", "snapchat.com", "sc-cdn.net",
        "reddit.com", "redd.it", "pinterest.com", "pinimg.com",
        "linkedin.com", "licdn.com", "threads.net", "telegram.org",
        "t.me", "whatsapp.com", "whatsapp.net", "discord.com",
        "discord.gg", "vk.com", "weibo.com", "tumblr.com",
    },
    "gaming": {
        "steampowered.com", "steamcommunity.com", "epicgames.com",
        "riotgames.com", "leagueoflegends.com", "playvalorant.com",
        "ea.com", "origin.com", "ubisoft.com", "battle.net",
        "blizzard.com", "minecraft.net", "mojang.com", "roblox.com",
        "fortnite.com", "pubg.com", "activision.com",
        "callofduty.com", "rockstargames.com", "gog.com",
        "playstation.com", "xbox.com", "nintendo.com", "twitch.tv",
        "faceit.com", "esea.net", "itch.io", "kongregate.com",
        "miniclip.com", "poki.com", "crazygames.com",
    },
    "streaming": {
        "youtube.com", "ytimg.com", "googlevideo.com", "netflix.com",
        "nflxvideo.net", "nflximg.net", "hulu.com", "disneyplus.com",
        "hbomax.com", "max.com", "primevideo.com", "twitch.tv",
        "ttvnw.net", "spotify.com", "scdn.co", "soundcloud.com",
        "deezer.com", "tidal.com", "vimeo.com", "dailymotion.com",
        "aparat.com", "namava.ir", "filimo.com", "crunchyroll.com",
        "peacocktv.com", "paramountplus.com", "apple.com",
        "music.apple.com", "tv.apple.com",
    },
}
POLICY_CATEGORY_KEYS = tuple(POLICY_CATEGORIES)

# Safe-search rewrite targets (v0.4.0).
SAFE_SEARCH_TARGETS = {
    "bing": "strict.bing.com",
    "youtube": "restrict.youtube.com",
    "google": "forcesafesearch.google.com",
}


def safe_search_target(qname):
    """CNAME target when qname is a search host safe-search covers."""
    name = (qname or "").rstrip(".").lower()
    if name in ("bing.com", "www.bing.com"):
        return SAFE_SEARCH_TARGETS["bing"]
    if name in ("youtube.com", "www.youtube.com", "m.youtube.com"):
        return SAFE_SEARCH_TARGETS["youtube"]
    parts = name.split(".")
    # google.com / www.google.co.uk / search.google.de ... but not
    # mail.google.com, googleapis.com or the target itself.
    if "google" in parts:
        idx = parts.index("google")
        host = parts[:idx]
        tld = parts[idx + 1:]
        if (host in ([], ["www"], ["search"])
                and 1 <= len(tld) <= 2
                and all(p.isalpha() and 2 <= len(p) <= 10 for p in tld)
                and name != SAFE_SEARCH_TARGETS["google"]):
            return SAFE_SEARCH_TARGETS["google"]
    return None


def default_policy():
    return {"block_categories": [], "safe_search": False,
            "custom_block": [], "custom_allow": []}


def parse_policy_row(row):
    policy = default_policy()
    if not row:
        return policy
    for key in ("block_categories", "custom_block", "custom_allow"):
        try:
            value = json.loads(row.get(key) or "[]")
        except (TypeError, ValueError):
            value = []
        if isinstance(value, list):
            policy[key] = [str(v).lower() for v in value]
    policy["safe_search"] = bool(row.get("safe_search"))
    return policy


NEGATIVE_CACHE_TTL = 60        # NXDOMAIN / NODATA caching
STALE_MAX_AGE = 3600           # serve-stale window after expiry
_DOMAIN_RE = re.compile(
    r"^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$")


def _matches(domain, domain_set):
    domain = domain.rstrip(".").lower()
    parts = domain.split(".")
    for i in range(len(parts)):
        if ".".join(parts[i:]) in domain_set:
            return True
    return False


def parse_blocklist_text(text):
    """Parse hosts-format and plain domain lists into a set of domains."""
    domains = set()
    for line in text.splitlines():
        line = line.strip().lower()
        if not line or line.startswith(("#", "!", "[", ";")):
            continue
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        parts = line.split()
        candidate = None
        if len(parts) >= 2:
            # hosts format: "0.0.0.0 ads.example.com" (take the hostname;
            # extra aliases on the same line are added too)
            try:
                ipaddress.ip_address(parts[0])
                for part in parts[1:]:
                    part = part.rstrip(".")
                    if _DOMAIN_RE.match(part) and part not in (
                            "localhost", "localhost.localdomain", "broadcasthost"):
                        domains.add(part)
                continue
            except ValueError:
                candidate = parts[0]
        else:
            candidate = parts[0]
        candidate = candidate.split("$", 1)[0]
        candidate = candidate.rstrip(".").lstrip("*.").removeprefix("||").rstrip("^")
        if _DOMAIN_RE.match(candidate):
            domains.add(candidate)
    domains.discard("localhost")
    return domains


class RateLimiter:
    """Per-key token bucket. Thread-safe; stale buckets are pruned."""

    def __init__(self, max_buckets=20000):
        self._buckets = {}  # key -> [tokens, last_seen]
        self._lock = threading.Lock()
        self.max_buckets = max_buckets
        self._last_prune = 0.0

    def allow(self, key, qps, burst):
        if qps is None or qps <= 0:
            return True
        burst = max(1.0, float(burst or qps))
        now = time.monotonic()
        with self._lock:
            if len(self._buckets) > self.max_buckets:
                if now - self._last_prune > 60:
                    self._last_prune = now
                    cutoff = now - 600
                    self._buckets = {k: v for k, v in self._buckets.items()
                                     if v[1] > cutoff}
                # Hard cap ALWAYS (not just on the 60s prune): evict
                # least-recently-seen down to 90% so spoofed-source
                # floods cannot grow memory unbounded between prunes.
                if len(self._buckets) > self.max_buckets:
                    keep = sorted(self._buckets.items(),
                                  key=lambda kv: kv[1][1],
                                  reverse=True)[:max(1, int(self.max_buckets * 0.9))]
                    self._buckets = dict(keep)
            tokens, last = self._buckets.get(key, (burst, now))
            tokens = min(burst, tokens + (now - last) * qps)
            if tokens >= 1.0:
                self._buckets[key] = (tokens - 1.0, now)
                return True
            self._buckets[key] = (tokens, now)
            return False


class DNSCache:
    """Response cache with negative entries and serve-stale support.

    Expired entries are kept (until evicted) so they can be served stale
    when every upstream fails.
    """

    def __init__(self, max_entries=5000):
        self._data = {}  # key -> (expiry, packet, stored_at)
        self._lock = threading.Lock()
        self.max_entries = max_entries
        self.hits = 0
        self.misses = 0

    @property
    def size(self):
        with self._lock:
            return len(self._data)

    @staticmethod
    def _key(qname, qtype, extra=""):
        return (qname.lower(), qtype.upper(), extra)

    def get(self, qname, qtype, extra=""):
        key = self._key(qname, qtype, extra)
        with self._lock:
            entry = self._data.get(key)
            if entry and entry[0] > time.time():
                self.hits += 1
                elapsed = time.time() - entry[2]
                return dns_wire.patch_response_ttls(entry[1], elapsed)
            self.misses += 1
            return None

    def get_stale(self, qname, qtype, max_age=STALE_MAX_AGE, extra=""):
        """Expired-but-recent entry for serve-stale, else None."""
        key = self._key(qname, qtype, extra)
        with self._lock:
            entry = self._data.get(key)
            if entry and entry[0] <= time.time() <= entry[0] + max_age:
                return dns_wire.patch_response_ttls(entry[1], 0, stale=True)
            return None

    def put(self, qname, qtype, packet, ttl, extra=""):
        if ttl is None or ttl <= 0:
            return
        ttl = min(ttl, 3600)
        with self._lock:
            if self.max_entries and len(self._data) >= self.max_entries:
                # Drop oldest-expiring entries.
                for key in sorted(self._data, key=lambda k: self._data[k][0])[:500]:
                    del self._data[key]
            self._data[self._key(qname, qtype, extra)] = (time.time() + ttl, packet, time.time())

    def clear(self):
        """Flush every entry; returns how many were dropped."""
        with self._lock:
            count = len(self._data)
            self._data.clear()
            return count

    def hit_rate(self):
        with self._lock:
            total = self.hits + self.misses
            return round(100.0 * self.hits / total, 1) if total else 0.0


class Resolver:
    """Forwarding resolver with cache + blocklist. Used by the DNS engine."""

    def __init__(self, db):
        self.db = db
        self.smart = SmartDNS(db)
        self.cache = DNSCache()
        self.limiter = RateLimiter()
        self.rate_limited = 0
        self._stats_lock = threading.Lock()
        self._upstream_stats = {}  # ip -> dict(queries,errors,latency_ms,ok)
        # v0.7.0: in-memory ring of upstream latency samples.
        self._upstream_history = collections.deque(maxlen=500)
        self._remote_domains = None      # in-memory set, loaded lazily
        self._remote_lock = threading.Lock()
        self._custom_cache = None        # (loaded_at, allow_set, deny_set)
        self._custom_lock = threading.Lock()
        self._rewrite_cache = None       # (loaded_at, [rewrite rows])
        self._rewrite_lock = threading.Lock()
        self._policy_cache = {}          # client_ip -> (loaded_at, policy|None)
        self._policy_lock = threading.Lock()

    # -- settings helpers ------------------------------------------------------
    def _setting_float(self, key, default):
        try:
            value = float(self.db.get_setting(key, "") or default)
        except (TypeError, ValueError, OverflowError):
            return float(default)
        if not math.isfinite(value):
            return float(default)
        return max(-1e9, min(value, 1e9))

    # -- policy ----------------------------------------------------------------
    def allowed_networks(self):
        raw = self.db.get_setting("allowed_cidrs", "")
        networks = []
        for part in raw.split(","):
            part = part.strip()
            if not part:
                continue
            try:
                networks.append(ipaddress.ip_network(part, strict=False))
            except ValueError:
                continue
        return networks

    def client_allowed(self, client_ip):
        try:
            ip = ipaddress.ip_address(client_ip)
        except ValueError:
            return False
        return any(ip in net for net in self.allowed_networks() if ip.version == net.version)

    def public_resolver(self):
        return any(net.prefixlen == 0 for net in self.allowed_networks())

    def client_rule(self, client_ip):
        """Most-specific resolver_clients row matching the client, or None."""
        try:
            ip = ipaddress.ip_address(client_ip)
        except ValueError:
            return None
        best, best_len = None, -1
        for rule in self.db.query("SELECT * FROM resolver_clients"):
            try:
                net = ipaddress.ip_network(rule["cidr"], strict=False)
            except ValueError:
                continue
            if ip.version == net.version and ip in net and net.prefixlen > best_len:
                best, best_len = rule, net.prefixlen
        return best

    def profile_for_client(self, client_ip, rule=None):
        """Per-CIDR profile override, else the General/default profile."""
        if rule is None:
            rule = self.client_rule(client_ip)
        if rule is not None and rule.get("profile_id"):
            profile = self.db.query_one(
                "SELECT * FROM profiles WHERE id=?", (rule["profile_id"],))
            if profile:
                return profile
        profile = self.db.query_one("SELECT * FROM profiles WHERE name='General'")
        if profile is None:
            profile = self.db.query_one("SELECT * FROM profiles ORDER BY id LIMIT 1")
        return profile or {
            "name": "default", "upstreams": self.db.get_setting("upstreams", "1.1.1.1"),
            "block_ads": 0, "block_malware": 1,
        }

    def check_rate(self, client_ip, rule=None):
        """True if the query may proceed; counts refusals."""
        if rule is None:
            rule = self.client_rule(client_ip)
        qps = None
        if rule is not None and rule.get("rate_limit_qps"):
            qps = float(rule["rate_limit_qps"])
        else:
            qps = self._setting_float("rate_limit_qps", 50)
        burst = self._setting_float("rate_limit_burst", 100)
        if self.limiter.allow(client_ip, qps, burst):
            return True
        with self._stats_lock:
            self.rate_limited += 1
        return False

    # -- blocklist ---------------------------------------------------------------
    def _custom_lists(self):
        with self._custom_lock:
            cached = self._custom_cache
            if cached and time.time() - cached[0] < 5:
                return cached[1], cached[2]
            custom = self.db.query("SELECT domain,list_type FROM blocklist_custom")
            allow = {r["domain"] for r in custom if r["list_type"] == "allow"}
            deny = {r["domain"] for r in custom if r["list_type"] == "deny"}
            self._custom_cache = (time.time(), allow, deny)
            return allow, deny

    def invalidate_custom(self):
        with self._custom_lock:
            self._custom_cache = None

    def remote_domains(self):
        with self._remote_lock:
            if self._remote_domains is None:
                try:
                    self._remote_domains = {
                        r["domain"] for r in
                        self.db.query("SELECT domain FROM blocklist_remote")}
                except Exception:
                    self._remote_domains = set()
            return self._remote_domains

    def is_blocked(self, qname, profile):
        if self.db.get_setting("blocklist_enabled", "1") != "1":
            return False
        allow, deny = self._custom_lists()
        if _matches(qname, allow):
            return False
        if _matches(qname, deny):
            return True
        if profile.get("block_ads") and _matches(qname, ADS_DOMAINS):
            return True
        if profile.get("block_malware") and _matches(qname, MALWARE_DOMAINS):
            return True
        # Remote list (ads+malware): applies when either category is on.
        if profile.get("block_ads") or profile.get("block_malware"):
            if _matches(qname, self.remote_domains()):
                return True
        return False

    def refresh_blocklist(self, fetch=None):
        """Fetch configured blocklist URLs and replace the remote table.

        Returns {"count": n, "errors": [...]}; failures are reported, never
        raised, and a failed refresh keeps the previous list.
        """
        urls = [u.strip() for u in
                (self.db.get_setting("blocklist_urls", "") or "").replace("\n", ",").split(",")
                if u.strip()]
        domains, errors = set(), []
        for url in urls:
            try:
                if fetch is not None:
                    text = fetch(url)
                else:
                    req = urllib.request.Request(
                        url, headers={"User-Agent": "GiksDNS/0.2 blocklist"})
                    with urllib.request.urlopen(req, timeout=20) as resp:
                        raw = resp.read(32 * 1024 * 1024 + 1)
                        if len(raw) > 32 * 1024 * 1024:
                            raise ValueError("blocklist response too large")
                        text = raw.decode("utf-8", "replace")
                domains |= parse_blocklist_text(text)
            except Exception as err:  # network/parse failure: keep old list
                errors.append(f"{url}: {err}")
        if errors:
            # Partial or total failure: keep the previous list intact
            # (a shrinking blocklist is worse than a stale one), alert,
            # and stamp the attempt so the refresher backs off instead
            # of retrying/alerting every minute.
            alerts.send_alert(
                self.db, "blocklist_refresh_failed",
                "GiksDNS: blocklist refresh failed: "
                + "; ".join(errors)[:500],
                {"errors": errors})
            try:
                self.db.set_setting("blocklist_last_attempt", str(time.time()))
            except Exception:
                pass
            return {"count": len(self.remote_domains()), "errors": errors,
                    "updated": False}
        now = time.time()
        conn = self.db.conn()
        try:
            conn.execute("BEGIN")
            conn.execute("DELETE FROM blocklist_remote")
            conn.executemany(
                "INSERT OR IGNORE INTO blocklist_remote(domain,source,updated_at)"
                " VALUES(?,?,?)",
                [(d, ",".join(urls)[:200], now) for d in domains])
            conn.commit()
        except Exception as err:
            conn.rollback()
            return {"count": len(self.remote_domains()),
                    "errors": errors + [str(err)], "updated": False}
        with self._remote_lock:
            self._remote_domains = domains
        self.db.set_setting("blocklist_last_update", str(now))
        return {"count": len(domains), "errors": errors, "updated": True}

    def blocklist_info(self):
        last = self.db.get_setting("blocklist_last_update", "")
        try:
            last_update = float(last) if last else None
        except (TypeError, ValueError, OverflowError):
            last_update = None
        if last_update is not None and not math.isfinite(last_update):
            last_update = None
        return {
            "remote_count": len(self.remote_domains()),
            "custom_count": self.db.query_one(
                "SELECT COUNT(*) c FROM blocklist_custom")["c"],
            "last_update": last_update,
        }

    def start_blocklist_refresher(self):
        """Background thread: refresh when due (checked every minute)."""
        stop = threading.Event()

        def loop():
            while not stop.wait(5):
                try:
                    hours = self._setting_float("blocklist_refresh_hours", 24)
                    if hours > 0 and self.db.get_setting("blocklist_enabled", "1") == "1":
                        last = self.blocklist_info()["last_update"] or 0
                        try:
                            attempt = float(self.db.get_setting(
                                "blocklist_last_attempt", "") or 0)
                        except ValueError:
                            attempt = 0
                        # After a failure wait at least an hour before
                        # retrying (alerts are deduped by this too).
                        if time.time() - last >= hours * 3600 \
                                and time.time() - attempt >= 3600:
                            self.refresh_blocklist()
                except Exception:
                    pass  # refresher must never take the server down
                if stop.wait(55):
                    break

        thread = threading.Thread(target=loop, daemon=True, name="blocklist-refresh")
        thread.start()
        return stop

    # -- upstream forwarding -----------------------------------------------------
    def _record_upstream(self, ip, ok, latency_ms=None):
        with self._stats_lock:
            self._upstream_history.append({
                "ts": time.time(), "upstream": ip,
                "latency_ms": (round(latency_ms, 2)
                               if ok and latency_ms is not None else None),
                "ok": bool(ok)})
            stats = self._upstream_stats.setdefault(
                ip, {"ip": ip, "queries": 0, "errors": 0,
                     "latency_ms": None, "ok": None})
            stats["queries"] += 1
            stats["ok"] = bool(ok)
            if ok and latency_ms is not None:
                if stats["latency_ms"] is None:
                    stats["latency_ms"] = round(latency_ms, 2)
                else:  # EWMA, alpha=0.3
                    stats["latency_ms"] = round(
                        0.7 * stats["latency_ms"] + 0.3 * latency_ms, 2)
            elif not ok:
                stats["errors"] += 1

    def upstream_history(self, limit=200):
        """Newest-last latency samples (v0.7.0), capped at the ring size."""
        try:
            limit = max(1, min(int(limit), 500))
        except (TypeError, ValueError):
            limit = 200
        with self._stats_lock:
            items = list(self._upstream_history)
        return items[-limit:]

    def upstream_stats(self, configured=None):
        with self._stats_lock:
            stats = {ip: dict(s) for ip, s in self._upstream_stats.items()}
        result = []
        seen = set()
        for ip in (configured or []):
            ip = ip.strip()
            if ip and ip not in seen:
                seen.add(ip)
                result.append(stats.get(ip, {"ip": ip, "queries": 0, "errors": 0,
                                             "latency_ms": None, "ok": None}))
        for ip, entry in stats.items():
            if ip not in seen:
                result.append(entry)
        return result

    def _sorted_upstreams(self, upstreams):
        """Fastest-known first (unknown upstreams get a neutral prior)."""
        with self._stats_lock:
            stats = {ip: dict(s) for ip, s in self._upstream_stats.items()}

        def score(ip):
            entry = stats.get(ip)
            if not entry:
                return 50.0
            base = entry["latency_ms"] if entry["latency_ms"] is not None else 50.0
            if entry.get("ok") is False:
                base += 1000.0  # last attempt failed: deprioritize hard
            return base + min(entry.get("errors", 0), 20) * 10.0

        return sorted(upstreams, key=score)

    def _query_upstream(self, packet, upstream, timeout, expect=None):
        """One upstream exchange. Connected UDP (kernel filters source),
        overall deadline (junk packets cannot extend it), response must
        be QR with matching txid AND question. TC answers retry TCP."""
        family = socket.AF_INET6 if ":" in upstream else socket.AF_INET
        started = time.monotonic()
        deadline = started + timeout
        sock = socket.socket(family, socket.SOCK_DGRAM)
        try:
            sock.connect((upstream, 53))
            sock.send(packet)
            while True:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise socket.timeout("upstream timeout")
                sock.settimeout(remaining)
                data = sock.recv(65535)
                if len(data) < 12 or data[:2] != packet[:2]:
                    continue
                if expect is not None and not dns_wire.validate_upstream_response(
                        data, expect[0], expect[1], expect[2]):
                    continue
                break
        finally:
            sock.close()
        if len(data) >= 4 and struct.unpack(">H", data[2:4])[0] & 0x0200:
            # Truncated: retry over TCP for the full answer.
            tcp_deadline = max(deadline, time.monotonic() + timeout)
            with socket.create_connection(
                    (upstream, 53),
                    timeout=max(0.1, tcp_deadline - time.monotonic())) as tcp:
                tcp.sendall(struct.pack(">H", len(packet)) + packet)
                header = b""
                while len(header) < 2:
                    chunk = tcp.recv(2 - len(header))
                    if not chunk:
                        raise ConnectionError("upstream TCP closed")
                    header += chunk
                length = struct.unpack(">H", header)[0]
                data = b""
                while len(data) < length:
                    chunk = tcp.recv(length - len(data))
                    if not chunk:
                        raise ConnectionError("upstream TCP closed")
                    data += chunk
            if len(data) < 12 or data[:2] != packet[:2]:
                raise ConnectionError("upstream TCP txid mismatch")
            if expect is not None and not dns_wire.validate_upstream_response(
                    data, expect[0], expect[1], expect[2]):
                raise ConnectionError("upstream TCP question mismatch")
        return data, (time.monotonic() - started) * 1000

    def forward(self, packet, upstreams, timeout=2.5, query=None):
        """Race the fastest upstreams; first good response wins.

        Error rcodes (SERVFAIL/REFUSED/FORMERR/BADVERS) count as
        failures so another upstream can still answer. The upstream
        query is rebuilt with a fresh random txid when the parsed
        query is available (cache-poisoning guard); the reply's txid
        is patched back to the client's.
        """
        candidates = [u.strip() for u in upstreams if u and u.strip()]
        if not candidates:
            return None
        candidates = self._sorted_upstreams(candidates)
        expect = None
        wire = packet
        client_txid = packet[:2]
        if query is not None and query.questions:
            q = query.questions[0]
            expect = (q.name, q.qtype_code, q.qclass)
            wire = dns_wire.build_query_packet(
                q.name, q.qtype_code,
                txid=secrets.randbelow(65536), rd=query.rd, cd=query.cd,
                edns=True, do=query.edns_do)
        overall_deadline = time.monotonic() + max(timeout * 2, 5.0)
        last_error_response = None
        for start in range(0, len(candidates), 3):
            if time.monotonic() >= overall_deadline:
                break
            batch = candidates[start:start + 3]
            results = queue.Queue()

            def worker(ip):
                try:
                    data, latency = self._query_upstream(
                        wire, ip, timeout, expect=expect)
                    results.put((ip, data, latency, None))
                except Exception as err:
                    results.put((ip, None, None, err))

            for ip in batch:
                threading.Thread(target=worker, args=(ip,), daemon=True).start()
            deadline = min(time.monotonic() + timeout + 0.5, overall_deadline)
            failures = 0
            while failures < len(batch):
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    break
                try:
                    ip, data, latency, err = results.get(timeout=remaining)
                except queue.Empty:
                    break
                if data is not None:
                    rcode = dns_wire.extended_rcode(data)
                    if rcode in (1, 2, 4, 5, 16):
                        self._record_upstream(ip, False)
                        last_error_response = data
                        failures += 1
                        continue
                    self._record_upstream(ip, True, latency)
                    return client_txid + data[2:]
                self._record_upstream(ip, False)
                failures += 1
        if last_error_response is not None:
            return client_txid + last_error_response[2:]
        return None

    def test_upstream(self, ip, timeout=3.0):
        packet = dns_wire.build_query_packet(
            "example.com", "A", txid=secrets.randbelow(65536))
        try:
            _data, latency = self._query_upstream(
                packet, ip, timeout, expect=("example.com", 1, 1))
            self._record_upstream(ip, True, latency)
            return {"ip": ip, "ok": True, "latency_ms": round(latency, 2)}
        except Exception:
            self._record_upstream(ip, False)
            return {"ip": ip, "ok": False, "latency_ms": None}

    def test_upstreams(self, ips, timeout=3.0):
        ips = list(ips)[:32]
        results = [None] * len(ips)

        def run(index, ip):
            results[index] = self.test_upstream(ip, timeout)

        threads = [threading.Thread(target=run, args=(i, ip), daemon=True)
                   for i, ip in enumerate(ips)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout + 2)
        return [r or {"ip": ips[i], "ok": False, "latency_ms": None}
                for i, r in enumerate(results)]

    # -- DNS rewrites (v0.4.0) ---------------------------------------------------
    def _rewrites(self):
        with self._rewrite_lock:
            cached = self._rewrite_cache
            if cached and time.time() - cached[0] < 5:
                return cached[1]
            try:
                rows = self.db.query(
                    "SELECT * FROM rewrites WHERE enabled=1")
            except Exception:
                rows = []
            self._rewrite_cache = (time.time(), rows)
            return rows

    def invalidate_rewrites(self):
        with self._rewrite_lock:
            self._rewrite_cache = None

    def find_rewrite(self, qname, qtype):
        """Best enabled rewrite for qname/qtype, or None.

        Suffix match (exact or parent domain); a CNAME rewrite answers
        A/AAAA/CNAME queries. Longest domain wins, exact qtype beats a
        CNAME rewrite on the same domain.
        """
        name = (qname or "").rstrip(".").lower()
        qtype = (qtype or "").upper()
        best, best_key = None, None
        for row in self._rewrites():
            domain = (row.get("domain") or "").lower()
            rtype = (row.get("qtype") or "A").upper()
            if not (name == domain or name.endswith("." + domain)):
                continue
            if rtype == qtype:
                exact = 1
            elif rtype == "CNAME" and qtype in ("A", "AAAA", "CNAME"):
                exact = 0
            else:
                continue
            key = (len(domain), exact)
            if best_key is None or key > best_key:
                best, best_key = row, key
        return best

    # -- per-subscriber policy (v0.4.0) -------------------------------------------
    def policy_for_client(self, client_ip):
        """Policy dict for a registered subscriber IP, else None.

        Cached briefly per IP; the API invalidates on policy/subscriber
        changes so edits take effect immediately.
        """
        with self._policy_lock:
            cached = self._policy_cache.get(client_ip)
            if cached and time.time() - cached[0] < 5:
                return cached[1]
        policy = None
        subscriber = self.smart.subscriber_for_ip(client_ip)
        if subscriber is not None:
            try:
                row = self.db.query_one(
                    "SELECT * FROM subscriber_policies"
                    " WHERE subscriber_id=?", (subscriber["id"],))
            except Exception:
                row = None
            policy = parse_policy_row(row)
        with self._policy_lock:
            if len(self._policy_cache) > 10000:
                self._policy_cache.clear()
            self._policy_cache[client_ip] = (time.time(), policy)
        return policy

    def invalidate_policies(self):
        with self._policy_lock:
            self._policy_cache.clear()
        # Subscriber/IP edits also change quota attribution.
        self.smart.invalidate_quota()

    def _blocked_answer(self, query, result):
        q = query.questions[0]
        if (self.db.get_setting("block_response", "nxdomain") == "zero"
                and q.qtype in ("A", "AAAA")):
            content = "0.0.0.0" if q.qtype == "A" else "::"
            record = {"type": q.qtype, "content": content, "ttl": 60}
            return (dns_wire.build_response(query, 0, [(q.name, record)]),
                    result, 1, 0)
        return (dns_wire.build_response(query, dns_wire.RCODE_NXDOMAIN, []),
                result, 1, 0)

    # -- main entry ----------------------------------------------------------------
    def resolve_wire(self, query, client_ip, protocol="udp"):
        """Return (response_bytes, result_label, blocked, cache_hit)."""
        if not query.questions:
            return dns_wire.build_response(query, dns_wire.RCODE_FORMERR, []), "FORMERR", 0, 0
        q = query.questions[0]
        rule = self.client_rule(client_ip)
        if self.smart.access_mode() == "whitelist":
            # Only registered subscriber IPs, enabled resolver-client
            # CIDRs and localhost may resolve (authoritative zones are
            # answered earlier, in the engine, for everyone).
            if not self.smart.whitelist_allowed(client_ip):
                return (dns_wire.build_response(query, dns_wire.RCODE_REFUSED, []),
                        "WHITELIST_REFUSED", 0, 0)
        elif rule is not None and not rule.get("enabled", 1) \
                and not self.smart.is_authorized_client(client_ip):
            return dns_wire.build_response(query, dns_wire.RCODE_REFUSED, []), "REFUSED", 0, 0
        elif not self.client_allowed(client_ip):
            return dns_wire.build_response(query, dns_wire.RCODE_REFUSED, []), "REFUSED", 0, 0

        profile = self.profile_for_client(client_ip, rule)

        # Per-subscriber policy (v0.4.0): custom_allow wins over every
        # block (policy categories, custom_block and the global
        # blocklist); safe-search rewrites search hosts; category /
        # custom_block matches are BLOCKED_POLICY. Checked before the
        # cache and SmartDNS so neither can leak a normal/smart answer
        # past the policy.
        policy = self.policy_for_client(client_ip)
        policy_allowed = False
        if policy is not None:
            if _matches(q.name, set(policy["custom_allow"])):
                policy_allowed = True
            elif _matches(q.name, set(policy["custom_block"])):
                return self._blocked_answer(query, "BLOCKED_POLICY")
            elif any(key in POLICY_CATEGORIES
                     and _matches(q.name, POLICY_CATEGORIES[key])
                     for key in policy["block_categories"]):
                return self._blocked_answer(query, "BLOCKED_POLICY")
            elif policy["safe_search"] and q.qtype.upper() in (
                    "A", "AAAA", "CNAME"):
                target = safe_search_target(q.name)
                if target:
                    record = {"type": "CNAME", "content": target, "ttl": 60}
                    return (dns_wire.build_response(
                                query, 0, [(q.name, record)],
                                authoritative=False),
                            "SAFE_SEARCH", 0, 0)

        # DNS rewrites (v0.4.0): admin-defined direct answers.
        rewrite = self.find_rewrite(q.name, q.qtype)
        if rewrite is not None:
            record = {"type": rewrite["qtype"].upper(),
                      "content": rewrite["answer"], "ttl": 60}
            return (dns_wire.build_response(query, 0, [(q.name, record)],
                                            authoritative=False),
                    "REWRITE", 0, 0)

        if not policy_allowed and self.is_blocked(q.name, profile):
            return self._blocked_answer(query, "BLOCKED")

        # SmartDNS: authorized clients get this server's public IP for
        # enabled smart domains (the SNI proxy then relays 80/443 to the
        # real origin). Non-authorized clients in public mode, and
        # everyone when smartdns is off, get ordinary answers. Checked
        # before the cache so a cached normal answer never leaks to an
        # authorized client (and smart answers are never cached).
        # v0.6.0: a subscriber over their traffic quota gets ordinary
        # upstream answers again (routed traffic stops, DNS keeps
        # working), so no SMART answer and no SNI relay for them.
        if (self.smart.smartdns_enabled()
                and q.qtype.upper() in ("A", "AAAA")
                and self.smart.is_smart_domain(q.name)
                and self.smart.is_authorized_client(client_ip)
                and not self.smart.quota_exceeded_for_client(client_ip)):
            public_ip = self.smart.public_ip()
            if public_ip:
                if q.qtype.upper() == "A":
                    record = {"type": "A", "content": public_ip, "ttl": 60}
                    return (dns_wire.build_response(
                                query, 0, [(q.name, record)],
                                authoritative=False),
                            "SMART", 0, 0)
                # AAAA: NODATA so clients fall back to the smart A answer.
                return (dns_wire.build_response(query, 0, [],
                                                authoritative=False),
                        "SMART", 0, 0)

        cache_enabled = self.db.get_setting("cache_enabled", "1") == "1"
        try:
            max_entries = int(self._setting_float(
                "cache_max_entries", self._setting_float("cache_size", 5000)))
        except (ValueError, OverflowError):
            max_entries = 5000
        with self.cache._lock:
            self.cache.max_entries = max_entries or 5000
        # Cache must not leak across profiles/upstream sets or CD/DO
        # variants of the same question.
        cache_extra = "{}|{}|cd={}|do={}".format(
            profile.get("id") or profile.get("name"),
            profile.get("upstreams") or "", int(query.cd), int(query.edns_do))
        cached = self.cache.get(q.name, q.qtype, cache_extra) \
            if cache_enabled else None
        if cached is not None:
            # Patch transaction ID to the client's.
            patched = struct.pack(">H", query.txid) + cached[2:]
            return patched, "CACHE", 0, 1

        upstreams = (profile.get("upstreams") or self.db.get_setting("upstreams", "1.1.1.1")).split(",")
        response = self.forward(query.raw, upstreams, query=query)
        upstream_rcode = dns_wire.extended_rcode(response) \
            if response is not None else None
        if response is None or upstream_rcode == dns_wire.RCODE_SERVFAIL:
            stale = self.cache.get_stale(q.name, q.qtype, extra=cache_extra) \
                if cache_enabled else None
            if stale is not None:
                patched = struct.pack(">H", query.txid) + stale[2:]
                return patched, "STALE", 0, 1
            if response is not None:
                return response, "SERVFAIL", 0, 0
            return (dns_wire.build_response(query, dns_wire.RCODE_SERVFAIL, []),
                    "SERVFAIL", 0, 0)
        try:
            rcode, answer_count, min_ttl, _answers = dns_wire.parse_response_meta(response)
            rcode = dns_wire.extended_rcode(response)
            truncated = bool(struct.unpack(">H", response[2:4])[0] & 0x0200)
            if cache_enabled and not truncated and rcode == 0 \
                    and answer_count > 0 and min_ttl:
                ttl = max(int(self._setting_float("cache_min_ttl", 0)),
                          min(min_ttl,
                              int(self._setting_float("cache_max_ttl", 3600)) or 3600))
                self.cache.put(q.name, q.qtype, response, ttl, cache_extra)
            elif cache_enabled and not truncated and (
                    rcode == dns_wire.RCODE_NXDOMAIN
                    or (rcode == 0 and answer_count == 0)):
                # Negative caching with SOA-derived TTL when present.
                neg_ttl = dns_wire.response_negative_ttl(response)
                if neg_ttl is None:
                    neg_ttl = NEGATIVE_CACHE_TTL
                if neg_ttl > 0:
                    self.cache.put(q.name, q.qtype, response, neg_ttl,
                                   cache_extra)
            label = dns_wire.RCODE_NAMES.get(rcode, str(rcode))
        except dns_wire.DNSFormatError:
            label = "UPSTREAM"
        return response, label, 0, 0
