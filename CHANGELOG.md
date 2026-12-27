# Changelog

All notable changes to GiksDNS are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versions
follow [Semantic Versioning](https://semver.org/).

## [0.4.0] - 2026-12-27

### Added
- **DNS rewrites:** admin-defined direct answers (`rewrites` table,
  CRUD `/api/v1/rewrites`). Suffix-matched (exact or parent domain),
  A/AAAA/CNAME (a CNAME rewrite also answers A/AAAA), longest domain
  wins, logged as `REWRITE` (category `normal`).
- **Per-subscriber policy:** `block_categories`
  (ads/gambling/adult/social/gaming/streaming curated starter lists),
  `safe_search` (google.* → forcesafesearch.google.com, bing →
  strict.bing.com, youtube → restrict.youtube.com), `custom_block`,
  `custom_allow` (allow wins over every block). Included in
  `GET /subscribers`, set via `PUT /subscribers/{id}/policy`; policy
  blocks log `BLOCKED_POLICY` (category `blocked`).
- **Named clients:** `PUT /clients/{ip}/name` (empty clears),
  `GET /clients` aggregates query counts/blocked/last-seen with the
  friendly name and subscriber username; enriched query/SNI rows gain
  `client_name`.
- **System:** `GET /system/resources` (CPU/memory/disk/uptime/load,
  version, Python, DB size, log rows, cache entries),
  `POST /system/cache/flush`, `GET /system/update-check` (GitHub
  VERSION, 6h cache, graceful offline).
- **Alert webhook:** `alert_webhook_url` setting +
  `POST /settings/alert-test`; fires (background thread, never blocks)
  on game-server failover and blocklist refresh failure with
  `{text,event,ts}` JSON.
- **Log retention + history:** `log_retention_days` (default 30,
  0 = forever) with hourly prune of query/SNI/audit logs;
  `GET /analytics/history?days=7` hourly total/blocked/refused/smart/
  cache buckets (days capped at 30, gaps filled).
- **Portal usage:** `GET /portal/api/usage` — today, last 7 days and
  top domains for the logged-in subscriber.
- Backups include rewrites, subscriber policies and client names;
  migrations are idempotent on existing databases.

## [0.3.2] - 2026-12-27

### Added
- **Live log backend:** query rows everywhere (`/queries`, dashboard
  `recent_queries`, portal status, SSE) are enriched with the
  subscriber `username`/`subscriber_name` resolved from the registered
  client IP and a `category` (`blocked`, `refused`, `smart`, `cache`,
  `error`, `normal`) so the panel can show who asked for what and how
  it ended.
- `GET /api/v1/queries` filters: `after_id` live-tail (ascending,
  limit ≤500, `last_id` in the response), `category`, `q`/`search`
  (qname, client IP, username), `client_ip`, `blocked=1`.
- `GET /api/v1/events`: Server-Sent Events stream (`hello`, then
  `query` and `sni` events with resumable `q-<id>`/`s-<id>` ids,
  15 s heartbeat, 20-stream cap) so pages update live without refresh.

### Fixed
- Every handled DNS query is now logged exactly once — including
  rate-limited, ANY/whitelist refusals and FORMERR packets with no
  readable question, which previously never reached the log.

## [0.3.1] - 2026-12-27

### Fixed
- **Keep-alive connection poisoning (bare HTTP 400/501, "click twice"):**
  error replies (403 CSRF, 401, 404, 422, ...) were sent before the
  request body was read, leaving JSON in the socket; the next request
  reusing that connection (browser or Caddy's pool) had its request line
  parsed out of the leftover body. The body is now read exactly once,
  before auth/routing, for every method (incl. DELETE/GET bodies and
  chunked encoding), and per-request state resets on every request of a
  reused connection. `HEAD`/`OPTIONS`/`PATCH` are handled (PATCH = PUT),
  unknown methods get a JSON 405, malformed requests a JSON 400 with
  `Connection: close` — never a bare HTML 501. Malformed
  `Content-Length`, oversized bodies (413 + close), `Expect: 100-continue`
  and broken pipes are handled.
- **Stale CSRF tokens:** login rotates the session and sets a
  double-submit `giksdns_csrf` cookie (refreshed by `/auth/me`); a CSRF
  403 for a valid session now returns the current `csrf_token` so the
  client can retry once. The persisted `server_secret` now wins over a
  changed `GIKSDNS_SECRET` env value, which previously invalidated the
  CSRF token of every live session on restart.
- `server_secret` no longer leaks via `GET /settings` (any role) or in
  downloadable backups; backup restore preserves the secret and live
  panel/portal sessions instead of logging everyone out.
- Malformed client input (non-object JSON, non-numeric ids/limits/
  settings, bad DoH type) returns 400/422 JSON instead of 500; settings
  numeric fields validate before any of them is written; backup import
  only accepts real table columns.

## [0.3.0] - 2026-12-27

### Added
- Subscribers (portal users separate from panel users) with
  username/password, enable/expiry, per-subscriber IP limit, registered
  IPs with last-seen, 24h query/traffic counters, admin CRUD +
  reset-password, and a public portal API (`/api/v1/portal/*`, page at
  `/portal`): login (rate-limited, httpOnly cookie), me/status,
  one-click current-IP registration (409 on IP bound to another
  subscriber or when the IP limit is reached), delete own IPs.
- Access mode setting: `public` (default, v0.2.0 behaviour) or
  `whitelist` — only registered subscriber IPs, enabled resolver-client
  CIDRs and localhost may resolve over UDP/TCP/DoH/DoT; authoritative
  zones still answer everyone.
- SmartDNS: preset categories (gaming, PlayStation/Xbox, Discord/Twitch,
  music/video, AI, developer, social, Google services, game downloads)
  with per-category toggles, custom smart domains, and a separate
  downloads-via-proxy gate. Authorized clients receive this server's
  public IP (TTL 60, AAAA NODATA) for enabled smart domains.
- SNI/Host relay proxy: the app now owns host 80/443, forwards panel
  traffic to internal Caddy with PROXY protocol (real client IP in
  X-Forwarded-For; ACME HTTP-01/TLS-ALPN pass through), and relays
  authorized smart-domain TCP connections to the real origin resolved
  via upstream DNS. TLS is never terminated; relay log + stats API.
  Caddy no longer publishes host ports (HTTP/3/UDP 443 dropped).
- `GET /api/v1/smart`, `PUT /api/v1/smart/settings`, smart-domain CRUD;
  `/system` gains access/smart/subscriber/portal fields; settings accept
  the new keys; backups include subscribers, subscriber IPs and smart
  domains (not portal sessions).

### Honest limits
- Only TCP 80/443 SNI/Host traffic is relayed; game UDP goes direct.
- DNSSEC signing and clustering remain roadmap.

## [0.2.0] - 2026-12-27

### Added
- The installed server is now a **public DNS server by default**
  (`allowed_cidrs=0.0.0.0/0,::/0`); existing installs on the old
  private-only default are migrated once (customised CIDRs respected,
  later changes never overridden).
- Anti-abuse for the public resolver: per-client-IP token-bucket rate
  limiting (`rate_limit_qps`/`rate_limit_burst`, per-client override),
  ANY query refusal, UDP response truncation with TC bit (EDNS-aware,
  1232 default cap), concurrency caps, disabled-client refusal.
- Resolver upgrades: negative caching (NXDOMAIN/NODATA, 60s),
  serve-stale on upstream failure (up to 1h), configurable cache size,
  upstream latency EWMA scoring with fastest-upstream racing, upstream
  stats; AD/CD bits preserved from upstream.
- DNS-over-TLS on port 853 reusing the panel domain's Let's Encrypt
  certificate from the Caddy volume (background retry until issued,
  reload on renewal). Compose publishes 853 and mounts caddy-data
  read-only into the app; installer checks/opens 853 and records
  `GIKSDNS_PUBLIC_IP`.
- Public DoH by default (`doh_public=1`, rate-limited, logged as
  protocol=doh); set to 0 to require authentication again.
- Remote blocklist: `blocklist_urls` (StevenBlack hosts by default),
  `blocklist_refresh_hours`, background auto-refresh, hosts/plain-list
  parser, `POST /api/v1/blocklist/refresh`; in-memory matching.
- Query log protocol column (udp/tcp/doh/dot); resolver clients gain
  name/enabled/rate_limit_qps/note (API + migration).
- New API: `GET /api/v1/analytics`, `GET /api/v1/system`,
  `POST /api/v1/upstreams/test`, Prometheus `GET /metrics` (auth);
  dashboard response extended with system + analytics.
- Installer summary now shows the DNS server IP for others, the DoH URL
  and the DoT host.

### Not included (roadmap)
- DNSSEC signing and clustering/multi-server sync are still planned,
  not in 0.2.0.

## [0.1.4] - 2026-12-27

### Fixed
- Panel page loaded blank: index.html referenced `app.js`/`app.css`
  relative to `/`, but assets are served under `/static/`. References
  fixed, root asset paths also served, regression test added.

## [0.1.3] - 2026-12-27

### Fixed
- Re-running the installer from inside the install directory now pulls
  updates first (previously it reused the old checkout, so fixes never
  arrived).
- Child commands (docker compose, git) no longer consume the piped
  installer script from stdin, which silently ate the final summary.
- Installer adds the hostname to /etc/hosts when missing, silencing
  "sudo: unable to resolve host" warnings on some VPS images.

## [0.1.2] - 2026-12-27

### Fixed
- Caddy crash-looped when no ACME email was configured: `tls {$ACME_EMAIL}`
  expanded to a bare `tls` directive. The installer now selects
  `Caddyfile.email` only when an email is set, and repairs the selection
  in existing `.env` files on re-run. Automatic HTTPS works either way.

## [0.1.1] - 2026-12-27

### Fixed
- Installer now automatically frees port 53 from Ubuntu's
  systemd-resolved stub listener (127.0.0.53) instead of only warning,
  which previously made the first `docker compose up` fail with
  "address already in use". Opt out with `GIKSDNS_SKIP_RESOLVED_FIX=1`.
- Installer fails early with a clear message if ports 53/80/443 are held
  by another service.

### Changed
- Prettier installer output: banner, coloured steps and a summary box.

## [0.1.0] - 2026-12-27

Initial release.

### Added
- Web panel with login, TOTP two-factor authentication, role-based users
  (admin / operator / viewer) and API keys.
- Authoritative DNS server (UDP + TCP) with zones and records:
  A, AAAA, CNAME, MX, TXT, NS, SRV, CAA, PTR, SOA; zone import/export
  (BIND-style) and record templates.
- Recursive resolver with per-client profiles, domain blocklist, response
  cache, and allowed-CIDR access control (private/localhost by default —
  not an open resolver).
- DNS-over-HTTPS (DoH) endpoint: RFC 8484 wire format and JSON, behind
  authentication.
- Gaming servers: game server entries with health checks and automatic
  failover between backend IPs.
- Dynamic DNS (DDNS) hosts with token update endpoint.
- Dashboard with query statistics, query log and audit log.
- DNS lookup tool in the panel.
- Backup export/restore (JSON).
- One-command installer for Ubuntu/Debian with Docker + Caddy and
  automatic Let's Encrypt HTTPS for the panel domain (auto-renewal),
  plus update/uninstall scripts.
- REST API under `/api/v1` (see `docs/API.md`).

### Not included (roadmap)
- DNSSEC signing/validation, DNS-over-TLS (DoT), clustering/multi-server
  sync and anycast are planned for future releases, not in 0.1.0.
