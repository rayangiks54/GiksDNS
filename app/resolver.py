"""Recursive resolver: cache, blocklist, upstream racing, anti-abuse.

v0.2.0 makes the installed server a public DNS server by default, so the
abuse controls live here: per-client-IP token-bucket rate limiting (with
per-client overrides), ANY refusal (in the engine), UDP truncation (in the
engine), negative caching, serve-stale, and a remotely refreshed blocklist.
"""
import ipaddress
import json
import queue
import re
import secrets
import socket
import struct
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
    for i in range(len(parts) - 1):
        if ".".join(parts[i:]) in domain_set:
            return True
    return domain in domain_set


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
        candidate = candidate.rstrip(".").lstrip("*.").removeprefix("||").rstrip("^")
        if _DOMAIN_RE.match(candidate):
            domains.add(candidate)
    domains.discard("localhost")
    return domains


class RateLimiter:
    """Per-key token bucket. Thread-safe; stale buckets are pruned."""

    def __init__(self):
        self._buckets = {}  # key -> [tokens, last_seen]
        self._lock = threading.Lock()

    def allow(self, key, qps, burst):
        if qps is None or qps <= 0:
            return True
        burst = max(1.0, float(burst or qps))
        now = time.monotonic()
        with self._lock:
            if len(self._buckets) > 20000:
                cutoff = now - 600
                self._buckets = {k: v for k, v in self._buckets.items()
                                 if v[1] > cutoff}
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
        self._data = {}  # (qname,qtype) -> (expiry, packet)
        self._lock = threading.Lock()
        self.max_entries = max_entries
        self.hits = 0
        self.misses = 0

    @property
    def size(self):
        with self._lock:
            return len(self._data)

    def get(self, qname, qtype):
        key = (qname.lower(), qtype.upper())
        with self._lock:
            entry = self._data.get(key)
            if entry and entry[0] > time.time():
                self.hits += 1
                return entry[1]
            self.misses += 1
            return None

    def get_stale(self, qname, qtype, max_age=STALE_MAX_AGE):
        """Expired-but-recent entry for serve-stale, else None."""
        key = (qname.lower(), qtype.upper())
        with self._lock:
            entry = self._data.get(key)
            if entry and entry[0] <= time.time() <= entry[0] + max_age:
                return entry[1]
            return None

    def put(self, qname, qtype, packet, ttl):
        if ttl is None or ttl <= 0:
            return
        ttl = min(ttl, 3600)
        with self._lock:
            if self.max_entries and len(self._data) >= self.max_entries:
                # Drop oldest-expiring entries.
                for key in sorted(self._data, key=lambda k: self._data[k][0])[:500]:
                    del self._data[key]
            self._data[(qname.lower(), qtype.upper())] = (time.time() + ttl, packet)

    def clear(self):
        """Flush every entry; returns how many were dropped."""
        with self._lock:
            count = len(self._data)
            self._data.clear()
            return count

    def hit_rate(self):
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
            return float(self.db.get_setting(key, "") or default)
        except (TypeError, ValueError):
            return float(default)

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
                        text = resp.read(32 * 1024 * 1024).decode("utf-8", "replace")
                domains |= parse_blocklist_text(text)
            except Exception as err:  # network/parse failure: keep old list
                errors.append(f"{url}: {err}")
        if not domains:
            if errors:
                alerts.send_alert(
                    self.db, "blocklist_refresh_failed",
                    "GiksDNS: blocklist refresh failed: "
                    + "; ".join(errors)[:500],
                    {"errors": errors})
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
        except ValueError:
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
                        if time.time() - last >= hours * 3600:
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
            latency = {ip: s["latency_ms"] for ip, s in self._upstream_stats.items()}
        return sorted(upstreams,
                      key=lambda ip: latency.get(ip) if latency.get(ip) is not None else 50.0)

    def _query_upstream(self, packet, upstream, timeout):
        family = socket.AF_INET6 if ":" in upstream else socket.AF_INET
        sock = socket.socket(family, socket.SOCK_DGRAM)
        sock.settimeout(timeout)
        started = time.monotonic()
        try:
            sock.sendto(packet, (upstream, 53))
            while True:
                data, _ = sock.recvfrom(4096)
                if len(data) >= 2 and data[:2] == packet[:2]:
                    return data, (time.monotonic() - started) * 1000
        finally:
            sock.close()

    def forward(self, packet, upstreams, timeout=2.5):
        """Race the fastest upstreams; first valid response wins.

        Returns response bytes (AD/CD bits preserved as upstream sent them)
        or None if every upstream failed.
        """
        candidates = [u.strip() for u in upstreams if u and u.strip()]
        if not candidates:
            return None
        candidates = self._sorted_upstreams(candidates)
        # Race in batches of 3: low latency without spraying every upstream.
        for start in range(0, len(candidates), 3):
            batch = candidates[start:start + 3]
            results = queue.Queue()

            def worker(ip):
                try:
                    data, latency = self._query_upstream(packet, ip, timeout)
                    results.put((ip, data, latency, None))
                except Exception as err:
                    results.put((ip, None, None, err))

            for ip in batch:
                threading.Thread(target=worker, args=(ip,), daemon=True).start()
            deadline = time.monotonic() + timeout + 0.5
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
                    self._record_upstream(ip, True, latency)
                    return data
                self._record_upstream(ip, False)
                failures += 1
            # Whole batch failed/timed out: try the next batch, if any.
        return None

    def test_upstream(self, ip, timeout=3.0):
        packet = dns_wire.build_query_packet(
            "example.com", "A", txid=secrets.randbelow(65536))
        try:
            _data, latency = self._query_upstream(packet, ip, timeout)
            self._record_upstream(ip, True, latency)
            return {"ip": ip, "ok": True, "latency_ms": round(latency, 2)}
        except Exception:
            self._record_upstream(ip, False)
            return {"ip": ip, "ok": False, "latency_ms": None}

    def test_upstreams(self, ips, timeout=3.0):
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
        if rule is not None and not rule.get("enabled", 1):
            return dns_wire.build_response(query, dns_wire.RCODE_REFUSED, []), "REFUSED", 0, 0
        if self.smart.access_mode() == "whitelist":
            # Only registered subscriber IPs, enabled resolver-client
            # CIDRs and localhost may resolve (authoritative zones are
            # answered earlier, in the engine, for everyone).
            if not self.smart.whitelist_allowed(client_ip):
                return (dns_wire.build_response(query, dns_wire.RCODE_REFUSED, []),
                        "WHITELIST_REFUSED", 0, 0)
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
        self.cache.max_entries = int(
            self._setting_float("cache_max_entries",
                                self._setting_float("cache_size", 5000))) or 5000
        cached = self.cache.get(q.name, q.qtype) if cache_enabled else None
        if cached is not None:
            # Patch transaction ID to the client's.
            patched = struct.pack(">H", query.txid) + cached[2:]
            return patched, "CACHE", 0, 1

        upstreams = (profile.get("upstreams") or self.db.get_setting("upstreams", "1.1.1.1")).split(",")
        response = self.forward(query.raw, upstreams)
        if response is None:
            stale = self.cache.get_stale(q.name, q.qtype) if cache_enabled else None
            if stale is not None:
                patched = struct.pack(">H", query.txid) + stale[2:]
                return patched, "STALE", 0, 1
            return (dns_wire.build_response(query, dns_wire.RCODE_SERVFAIL, []),
                    "SERVFAIL", 0, 0)
        try:
            rcode, answer_count, min_ttl, _answers = dns_wire.parse_response_meta(response)
            if cache_enabled and rcode == 0 and answer_count > 0 and min_ttl:
                ttl = max(int(self._setting_float("cache_min_ttl", 0)),
                          min(min_ttl,
                              int(self._setting_float("cache_max_ttl", 3600)) or 3600))
                self.cache.put(q.name, q.qtype, response, ttl)
            elif cache_enabled and (rcode == dns_wire.RCODE_NXDOMAIN
                                    or (rcode == 0 and answer_count == 0)):
                # Negative caching (NXDOMAIN / NODATA).
                self.cache.put(q.name, q.qtype, response, NEGATIVE_CACHE_TTL)
            label = dns_wire.RCODE_NAMES.get(rcode, str(rcode))
        except dns_wire.DNSFormatError:
            label = "UPSTREAM"
        return response, label, 0, 0
