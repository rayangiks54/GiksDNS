# GiksDNS API Reference

Base URL: `https://<panel-domain>` (or `http://<server-ip>` in no-domain
mode). This covers the HTTP API as of v0.7.0. The `giksdns` terminal menu on
the server is a local tool and has no HTTP endpoints. (The terminal side is
English-only since v0.6.0; that doesn't affect the API.) All management endpoints live under `/api/v1` and speak JSON
(`Content-Type: application/json`), except zone export, backup export and
the DoH/DDNS endpoints noted below.

## Authentication

Two ways to authenticate:

1. **Session cookie** — `POST /api/v1/auth/login` sets an `HttpOnly`
   session cookie. State-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`)
   made with the cookie must also send the CSRF token returned by login /
   `GET /api/v1/auth/me` in the `X-CSRF-Token` header.
2. **API key** — send `X-API-Key: <key>` (or `Authorization: Bearer <key>`)
   on any request. The key acts as the panel user who created it, with
   that user's role. API keys are created in the panel
   (`/api/v1/api-keys`); the full key is shown only once at creation.
   API-key requests do not need a CSRF token.

If the user has TOTP two-factor authentication enabled, login requires the
`totp` field with a current 6-digit code.

### Roles

| Role | Permissions |
|---|---|
| `admin` | Everything, including panel users, settings, subscribers, profiles, resolver clients, backup export/restore, session revocation, auto-backup |
| (alerts/sessions) | Any signed-in role can read alerts and mark them read; listing/revoking panel sessions is admin-only (you always see your own current session flagged) |
| `operator` | Manage zones/records, game servers, DDNS, custom blocklist entries, rewrites, client names; flush the cache; read the audit log; create own API keys |
| `viewer` | Read-only access to panel data (can still create own API keys) |

Requests that exceed the caller's role return `403`.

## Error format

Errors are JSON with a machine-readable `error` code and a human-readable
`message`:

```json
{ "error": { "code": "not_found", "message": "zone not found" } }
```

A CSRF failure (`403`, code `csrf`) also carries a top-level
`csrf_token` with the current token, so a client with a stale token can
retry once instead of reloading.

Common status codes: `400` malformed request/DoH input, `401` not
authenticated / bad credentials, `403` insufficient role or bad CSRF
token, `404` not found, `405` method not allowed, `409` conflict (e.g.
duplicate zone/record), `413` body too large, `422` validation error,
`429` rate limited, `502` upstream did not answer (lookup/DoH),
`503` too many live-log streams, `500` internal error.

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/health` | none | `{"status":"ok","version":"0.7.0"}` — used by Docker healthcheck |

## Auth

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Body `{"username","password","totp"?}` → session cookie + `{"user":{…},"csrf_token":"…"}` |
| POST | `/api/v1/auth/logout` | Ends the session |
| GET | `/api/v1/auth/me` | Current user, role, TOTP status, CSRF token |
| POST | `/api/v1/auth/totp/setup` | Start TOTP enrollment → `{"secret","otpauth_url"}` (scan with an authenticator app) |
| POST | `/api/v1/auth/totp/enable` | Body `{"code"}` — confirm and enable 2FA |
| POST | `/api/v1/auth/totp/disable` | Body `{"password"}` — disable 2FA (password only, no TOTP code) |

## Dashboard

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/dashboard` | `{totals:{zones,records,queries_today,blocked_today,cache_hit_rate,game_servers,users}, queries_24h:[{hour,count,blocked}], top_domains, top_clients, recent_queries, top_traffic_users, health, system, analytics, unread_alerts, expiring_subscribers:[{id,username,name,expires_at,days_left}], cache:{size,hits,misses,hit_rate}}` (24h windows; `system` as below plus `uptime_seconds`; `expiring_subscribers` covers the next 7 days) |
| GET | `/api/v1/analytics?hours=24` | `{totals:{queries,blocked,cache_hits,unique_clients,avg_latency_ms}, by_protocol, by_result, by_qtype, top_domains, top_clients, top_traffic_users:[{username,subscriber_id,bytes}] (routed bytes, last 30 days), hourly:[{ts,count,blocked}], latency:{avg,p95}}` |
| GET | `/api/v1/system` | `{version, uptime_s, public_ip, panel_domain, doh_url, dot_host, dns_port, dot_enabled, doh_public, public_resolver, cache:{size,hits,misses,hit_rate}, upstreams:[{ip,latency_ms,ok,queries,errors}], rate_limited, blocklist:{remote_count,custom_count,last_update}}` |
| POST | `/api/v1/upstreams/test` | Body `{"upstreams":["1.1.1.1",…]}` → `{results:[{ip,ok,latency_ms}]}` (real DNS query to each) |
| GET | `/metrics` | Prometheus text format (auth required): query/blocked/cache/rate-limit counters, cache/blocklist/uptime gauges, SNI relay connection/byte totals, `giksdns_quota_exceeded_subscribers`, per-upstream latency/queries/errors |

## Zones & records

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/zones` | List zones |
| POST | `/api/v1/zones` | Create zone `{"name":"example.com"}` (apex SOA/NS are synthesized at answer time) |
| POST | `/api/v1/zones/import` | Import a whole zone as JSON `{"name","records":[{…},…]}` (creates the zone if needed, skips records that fail) → `{ok,zone,created}` |
| GET | `/api/v1/zones/{id}` | Zone row plus its `records` |
| PUT/PATCH | `/api/v1/zones/{id}` | Rename zone `{"name"}` |
| DELETE | `/api/v1/zones/{id}` | Delete zone and its records |
| GET | `/api/v1/zones/{id}/records` | List records |
| POST | `/api/v1/zones/{id}/records` | Create record `{"name","type","content","ttl"?,"priority"?,"port"?,"weight"?}` — types: A, AAAA, CNAME, MX, TXT, NS, SRV, CAA, PTR (no SOA; apex SOA/NS are synthesized) |
| GET/PUT/PATCH/DELETE | `/api/v1/zones/{id}/records/{record_id}` | Read / update (partial) / delete record |
| GET/PUT/PATCH/DELETE | `/api/v1/records/{record_id}` | Same, addressed directly by record id |
| POST | `/api/v1/zones/{id}/import` | Import records as JSON `{"records":[{…},…]}` into an existing zone → `{ok,created}` |
| GET | `/api/v1/zones/{id}/export` | Download zone as JSON (default); `?format=bind` for a BIND-style zone file (`text/plain`) |
| POST | `/api/v1/zones/{id}/templates` | Apply a record template `{"template":"website"|"email"|"minecraft"|"game","ip"?,"hostname"?,"port"?,"mail_host"?}` (idempotent) |

Record notes: `name` is relative to the zone (`@` = apex, `*` = wildcard).
The answer goes in `content` (not `value`). `priority` applies to MX/SRV,
`port`/`weight` to SRV; `ttl` defaults to 3600 (30–604800). Values are
validated per type (e.g. A must be an IPv4 address, CNAME cannot coexist
with other types at the same name and is not allowed at the apex).

## Game servers

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/game-servers` | List game servers with health status and active backend |
| POST | `/api/v1/game-servers` | Create `{"name","game_type":"minecraft"|"fivem"|"generic","ip","backup_ip"?,"port"?,"zone_id"?,"hostname"?,"auto_revert"?}` (port defaults 25565 minecraft / 30120 otherwise) |
| GET | `/api/v1/game-servers/{id}` | Details incl. `history` (last 50 checks) |
| PUT/PATCH | `/api/v1/game-servers/{id}` | Update (partial; same fields) |
| DELETE | `/api/v1/game-servers/{id}` | Delete |
| POST | `/api/v1/game-servers/{id}/check` | Run a health check now; failover switches the DNS answer to the first healthy backend |

## Resolver: settings, profiles, clients, blocklist

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/settings` | Server settings: `public_resolver`, `doh_public`, `dot_enabled`, `allowed_cidrs`, `upstreams`, `blocklist_urls`, `rate_limit_qps`, `rate_limit_burst`, `block_response`, `log_retention`, `cache_enabled`, `cache_max_entries`, `cache_min_ttl`, `cache_max_ttl`, `blocklist_enabled`, `blocklist_refresh_hours`, `access_mode`, `smartdns_enabled`, `sni_proxy_enabled`, `downloads_via_proxy`, `smart_categories`, `alert_webhook_url`, `log_retention_days`, `portal_title`, `portal_announcement`, `auto_backup_hours` (0=off), `auto_backup_keep`, … (unknown/legacy keys are returned as-is; the session secret never is) |
| PUT | `/api/v1/settings` | Update settings (admin; only known keys are written, null = blank/keep). Since v0.2.0 the resolver is **public by default** (`allowed_cidrs=0.0.0.0/0,::/0`) with anti-abuse guards (per-IP rate limits, ANY refusal, UDP truncation); set `public_resolver:false` or restrict `allowed_cidrs` to make it private. |
| GET/POST | `/api/v1/profiles` | Resolver profiles (Gaming / Family / General by default): `{name,upstreams,block_ads,block_malware}`. Writes are admin-only |
| PUT/DELETE | `/api/v1/profiles/{id}` | Update (partial) / delete (admin) |
| GET/POST | `/api/v1/resolver-clients` | Map client IPs/CIDRs to a profile; fields `name, cidr, profile_id, rate_limit_qps, note, enabled` (nulls allowed for optional fields; disabled clients are refused, `rate_limit_qps` overrides the global limit). Writes are admin-only |
| PUT/DELETE | `/api/v1/resolver-clients/{id}` | Update (partial) / delete client mapping (admin) |
| GET | `/api/v1/blocklist` | `{items:[custom entries], remote_count, custom_count, last_update}` |
| POST | `/api/v1/blocklist` | Add custom entry `{"domain":"ads.example.com","list_type":"deny"|"allow"}` (admin/operator) |
| DELETE | `/api/v1/blocklist/{id}` | Remove entry |
| POST | `/api/v1/blocklist/refresh` | Fetch `blocklist_urls` now (admin) → `{count, remote_count, errors, updated}`; failures are reported, previous list kept. Auto-refresh runs in the background every `blocklist_refresh_hours`. |

## Subscribers, portal & SmartDNS (v0.3.0)

Subscribers are end users of the DNS service, separate from panel users.
The owner creates them in the panel; they sign in at the portal page
(`GET /portal`) and register their current IP.

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/subscribers` | List / create (admin). Body `{username,password,name?,enabled?,expires_at?|expires?,max_ips?,note?,traffic_limit_gb?,traffic_period_days?}`. Rows: `{id,username,name,enabled,expires_at,expires,max_ips,note,ips:[{id,ip,label,created_at,last_seen}],query_count_24h,queries_24h,sni_bytes_24h,traffic_bytes_24h,traffic_limit_gb,traffic_period_days,traffic_used_bytes,traffic_remaining_bytes,traffic_percent,quota_exceeded,policy,created_at}` (never the password hash). `traffic_limit_gb:0` = unlimited (the default); `traffic_remaining_bytes`/`traffic_percent` are `null` when unlimited |
| GET/PUT/DELETE | `/api/v1/subscribers/{id}` | Details / partial update (admin; `{enabled}` alone works, blank/omitted password keeps the old one) / delete |
| POST | `/api/v1/subscribers/{id}/reset-password` | Body `{password}` (admin); also ends portal sessions |
| POST | `/api/v1/subscribers/{id}/traffic/reset` | Admin. Zeroes the subscriber's routed-traffic counter for the current period and clears `quota_exceeded` → the updated subscriber row (or `{ok:true,...}` with the traffic fields) |
| GET | `/api/v1/subscribers/{id}/ips` | Registered IPs |
| DELETE | `/api/v1/subscribers/{id}/ips/{ip_id}` | Remove a registered IP |
| POST | `/api/v1/portal/login` | Public, rate-limited. Body `{username,password}` → httpOnly `giksdns_portal` cookie. Errors: `401 unauthorized`, `403 subscriber_disabled`, `403 subscriber_expired`, `429 rate_limited` |
| POST | `/api/v1/portal/logout` | Ends the portal session |
| GET | `/api/v1/portal/me` | `{subscriber:{username,name,enabled,expires_at,max_ips}, current_ip, ip_registered, ips, dns:{ipv4,doh_url,dot_host}, access_mode, smartdns_enabled, sni_proxy_enabled, portal_title, portal_announcement}`. `portal_title`/`portal_announcement` come from settings (empty string when unset); the portal shows them at the top of the page. `current_ip` is the real client IP (first `X-Forwarded-For` hop; Caddy overwrites it from PROXY protocol) |
| GET | `/api/v1/portal/status` | `{current_ip, registered, ip_registered, recent_queries:[enriched query rows incl. qname,qtype,ts,result,username,category], recent_queries_count, smart_test_domain, access_mode, smartdns_enabled}` |
| POST | `/api/v1/portal/register-ip` | Register an IP, body `{ip?,label?}`. Without `ip` it registers the caller's current IP (one-click); with `ip` it registers that address instead — for a console/router or another device (v0.7.0). Manual IPs must be **global/public** addresses: private, loopback, link-local, multicast and reserved ranges are rejected with `422 invalid_ip`. The subscriber's `max_ips` limit applies either way. `409 ip_bound_conflict` if bound to another subscriber, `409 max_ips` at the limit, `403` disabled/expired |
| DELETE | `/api/v1/portal/ips/{id}` | Delete one of your own registered IPs |
| GET | `/api/v1/smart` | `{settings:{access_mode,smartdns_enabled,sni_proxy_enabled,downloads_via_proxy}, categories:[{key,name_fa,name_en,enabled,domain_count,sample_domains}], custom_domains, stats:{sni_connections_24h,sni_bytes_24h,top_sni_domains}}` |
| PUT | `/api/v1/smart/settings` | Admin. Body any of `{access_mode:"public"|"whitelist", smartdns_enabled, sni_proxy_enabled, downloads_via_proxy, categories:{key:bool}}` |
| POST | `/api/v1/smart/domains` | Admin. Body `{domain,enabled?,note?}` |
| PUT/DELETE | `/api/v1/smart/domains/{id}` | Admin. Partial PUT (`{enabled}` alone works) / delete |

Behaviour notes:

- `access_mode=public` (default) keeps v0.2.0 behaviour. In
  `whitelist` mode only registered subscriber IPs (enabled, unexpired),
  enabled resolver-client CIDRs and localhost may resolve over
  UDP/TCP/DoH/DoT (`WHITELIST_REFUSED` otherwise); authoritative zones
  still answer everyone.
- SmartDNS: authorized clients (registered IP / resolver-client /
  localhost) receive this server's public IP (A, TTL 60; AAAA NODATA)
  for enabled smart categories/custom domains; everyone else gets
  ordinary answers. Downloads domains additionally require
  `downloads_via_proxy` and the downloads category.
- The app owns host 80/443 (SNI/Host relay): panel traffic is forwarded
  to internal Caddy with PROXY protocol (ACME challenges included),
  authorized smart traffic is relayed to the real origin. TLS is never
  terminated. Only TCP 80/443 is relayed; game UDP goes direct.
- Traffic quota (v0.6.0): `traffic_limit_gb` caps the bytes a subscriber
  may route through this server per `traffic_period_days` period
  (0 = unlimited). Only relayed SmartDNS/SNI traffic counts, up + down;
  plain DNS queries don't. Usage is measured over a rolling window of the
  last `traffic_period_days` days (or since the last manual reset,
  whichever is later), so old usage falls out on its own; reset early via
  `POST /subscribers/{id}/traffic/reset`. Once
  `quota_exceeded` is true the subscriber no longer gets smart answers —
  smart domains resolve normally and connect direct — but ordinary DNS
  (and whitelist access) keeps working.
- `/api/v1/system` additionally returns `access_mode`,
  `smartdns_enabled`, `sni_proxy_enabled`, `downloads_via_proxy`,
  `subscribers_count`, `registered_ips_count`, `portal_url`.
  `/api/v1/settings` GET/PUT accept the same smart keys plus
  `smart_categories` / `smart_cat_<key>`.


## Bulk users, sessions, alerts, analytics, auto-backup (v0.7.0)

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/subscribers/bulk` | Admin. Create many subscribers at once. Body `{count, prefix?, password_length?, enabled?, expires_at?\|expires_days?, max_ips?, note?, traffic_limit_gb?, traffic_period_days?}` — usernames are `prefix` + number (`prefix` defaults to `user`), each gets a generated password. Taken usernames are skipped over when numbering → `201 {created:[{id,username,password,…}], count}`. Passwords are returned **once**, in this response only |
| GET | `/api/v1/sessions` | Active panel sessions (admin: all, others: own): `{items:[{id,user_id,username,ip,user_agent,created_at,expires_at,current}]}` (`current` marks the caller's own session) |
| DELETE | `/api/v1/sessions/{id}` | Revoke own (admin: any) a session; that browser is signed out on its next request. Revoking your own current session signs you out |
| GET | `/api/v1/alerts` | Alerts centre, newest first: `{items:[{id,ts,kind,title,detail,read}], unread_count}`. `?unread=1` for unread only, `?limit=` (≤500). Admin/operator only; every webhook alert event is also recorded here |
| POST | `/api/v1/alerts/{id}/read` | Mark one alert read → `{ok, unread_count}` |
| POST | `/api/v1/alerts/read-all` | Mark everything read → `{ok, unread_count:0}` |
| GET | `/api/v1/analytics/top-domains?hours=24&limit=20` | `{hours, items:[{domain,count,blocked}]}` most-queried domains in the window (`hours` ≤ 720, `limit` ≤ 100) |
| GET | `/api/v1/analytics/heatmap?days=7` | `{days, dates:[…], matrix:[7][24], blocked_matrix}` — query counts per day/hour, oldest day first (`days` 1–7) |
| GET | `/api/v1/system/cache` | `{entries,size,hits,misses,hit_rate,max_entries}` resolver cache stats |
| GET | `/api/v1/upstreams/history?limit=500` | `{items:[{ts,upstream,latency_ms,ok}]}` sampled upstream latency, oldest first |
| GET | `/api/v1/backup/auto` | Admin. Auto-backups: `{items:[{name,size,created_at}], auto_backup_hours, auto_backup_keep}` (newest first) |
| — | configure via settings `auto_backup_hours` (0=off) and `auto_backup_keep`; old backups beyond keep are pruned after each run |
| POST | `/api/v1/backup/auto/run` | Admin. Take an auto-backup now → `201 {ok,item:{name,size,created_at},…}` |
| GET | `/api/v1/backup/auto/{name}` | Admin. Download that backup file (same JSON format as `/backup/export`; treat as a secret) |

Notes:

- Portal branding (v0.7.0): settings `portal_title` and
  `portal_announcement` are plain text shown at the top of the portal;
  empty = hidden. They are returned by `GET /portal/me` and accepted by
  `PUT /settings`.
- Expiring subscribers: the next 7 days control how
  far ahead `expiring_subscribers` on the dashboard looks.
- Alerts are the in-panel copy of the events that also go to
  `alert_webhook_url` when one is configured; the webhook is unchanged.
- Auto-backups are stored on the server (data volume), not sent anywhere.
  Download the ones you care about; a dead disk takes them with it.

## Rewrites, policy, clients, system, alerts (v0.4.0)

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/rewrites` | List / create DNS rewrites. Body `{domain,answer,qtype:"A"|"AAAA"|"CNAME",enabled?,note?}`; answer validated per qtype. Rows `{id,domain,answer,qtype,enabled,note,created_at}` |
| PUT/DELETE | `/api/v1/rewrites/{id}` | Partial update (admin/operator) / delete. Engine: suffix match, CNAME rewrite answers A/AAAA/CNAME, longest domain wins, result `REWRITE` |
| PUT | `/api/v1/subscribers/{id}/policy` | Admin. Body any of `{block_categories:[ads,gambling,adult,social,gaming,streaming], safe_search, custom_block:[domains], custom_allow:[domains]}` → `{ok,policy:{...},...policy}`. `GET /subscribers` rows include `policy` (defaults when unset). custom_allow wins over all blocks; category/custom blocks log `BLOCKED_POLICY`; safe_search CNAMEs google.*→forcesafesearch.google.com, bing→strict.bing.com, youtube→restrict.youtube.com |
| GET | `/api/v1/clients` | Seen/registered/named client IPs: `{items:[{ip,client_ip,name,client_name,username,subscriber_name,queries,query_count,blocked,last_seen}]}` (max 500, newest first) |
| PUT | `/api/v1/clients/{ip}/name` | Admin/operator. Body `{name}`; empty name deletes. Enriched query/SNI rows include `client_name` |
| GET | `/api/v1/system/resources` | `{cpu_percent,memory:{used_bytes,total_bytes,percent},disk:{...},uptime_seconds,load_average:[1m,5m,15m],version,python,db_size_bytes,query_log_rows,cache_entries}` |
| POST | `/api/v1/system/cache/flush` | Admin/operator → `{ok,flushed}` |
| GET | `/api/v1/system/update-check` | `{current,latest,update_available,error}` from the GitHub `VERSION` file; 6h cache; offline → `latest:null` + `error` |
| POST | `/api/v1/settings/alert-test` | Admin. Sends `{text,event:"test",ts}` to `alert_webhook_url` (or body `{alert_webhook_url}`/`{url}` override) → `{ok,status,error}`; 422 when unconfigured/invalid. Settings GET/PUT also accept `alert_webhook_url` (http/https or empty) and `log_retention_days` (0–3650, default 30, 0 = forever; hourly prune of query/SNI/audit logs). Webhook also fires on game failover (`game_failover`) and blocklist refresh failure (`blocklist_refresh_failed`), always in the background |
| GET | `/api/v1/analytics/history?days=7` | `{days,items:[{hour_ts,total,blocked,refused,smart,cache}]}` hourly buckets, gaps filled, days capped at 30 |
| GET | `/api/v1/portal/api/usage` | Portal session required → `{today:{queries,blocked},last_7_days:[{date,queries,blocked}],top_domains:[{qname,count}],quota:{limit_gb,period_days,used_bytes,remaining_bytes,percent,exceeded,reset_at}}` for the subscriber's registered IPs. The portal draws its usage bar from `quota`; `remaining_bytes`/`percent` are `null` when unlimited. The same `quota` object is included in `GET /portal/me` and `GET /portal/status` |

## DDNS

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/ddns-hosts` | List / create DDNS hosts. Create body `{"zone_id","hostname"}`; response includes the host `token` and `update_url`, shown once (only the hash is stored, so a lost token means delete + recreate) |
| DELETE | `/api/v1/ddns-hosts/{id}` | Delete host |
| GET | `/ddns/update?host=<hostname>&token=<token>&ip=<ipv4>` | Public update endpoint (token-authenticated). `ip` may be omitted to use the caller's IP. Returns plain text (`good <ip>` / `nochg <ip>` / error). |

Example (router/cron):

```bash
curl "https://panel.example.com/ddns/update?host=home.example.com&token=YOUR_TOKEN"
```

## Users & API keys

Panel users are admin-only. API keys belong to the signed-in user: any
role can list/create/revoke its own keys, and a key carries that user's
role.

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/users` | List / create users `{"username","password","role"}` |
| PUT/DELETE | `/api/v1/users/{id}` | Update role/password / delete user |
| GET/POST | `/api/v1/api-keys` | List keys (metadata only) / create key — full key returned once |
| DELETE | `/api/v1/api-keys/{id}` | Revoke key |

## Logs & tools

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/queries` | DNS query log, newest first. Rows are enriched with `username`/`subscriber_name` (subscriber who registered `client_ip`, else `null`) and `category`: `blocked`\|`refused`\|`smart`\|`cache`\|`error`\|`normal`. Filters: `?limit=` (≤1000), `?category=`, `?q=`/`?search=` (qname, client IP, subscriber username/name), `?client_ip=`, `?blocked=1`. Live-tail mode: `?after_id=<id>` returns rows with `id > after_id` in ascending order (limit ≤500) plus `last_id` |
| GET | `/api/v1/events` | **Live log (Server-Sent Events)**, session or API-key auth. Sends `hello` `{server_time,last_query_id,last_sni_id}`, then `query` events (enriched rows as above, `id: q-<id>`) and `sni` events `{id,ts,client_ip,username,subscriber_name,domain,bytes_up,bytes_down,duration_ms,result}` (`id: s-<id>`), heartbeat comment every 15 s. Resume without duplicates via `?after_id=&after_sni_id=` (aliases `last_query_id`/`last_sni_id`) or the `Last-Event-ID` header; without a cursor only new rows stream. Max 20 concurrent streams (503 beyond) |
| GET | `/api/v1/audit` | Audit log of panel/API actions (admin/operator; `?limit=` ≤1000) |
| POST | `/api/v1/tools/lookup` | DNS lookup `{"name":"example.com","type":"A","source"?:"upstream"}` → `{name,type,rcode,answers,latency_ms}`. Default asks this server itself; `"source":"upstream"` asks the configured upstreams |

## Backup

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/backup/export` | Download full backup JSON (admin): users, zones, records, settings (minus the session secret), game servers, DDNS hosts, profiles, resolver clients, custom blocklist, API keys, subscribers + their IPs/policies, smart domains, rewrites, client names |
| POST | `/api/v1/backup/restore` | Restore from backup JSON (admin; replaces current data — take a fresh export first). Live panel/portal sessions and this install's session secret survive the restore |

Scheduled auto-backups (v0.7.0) live under `/api/v1/backup/auto*` —
see the v0.7.0 section above.

The export contains password hashes, TOTP secrets, API-key hashes and
subscriber password hashes. Treat backup files as secrets.

## DNS-over-HTTPS (DoH)

`GET`/`POST /dns-query` — **public by default** since v0.2.0
(`doh_public=1`, rate-limited per client IP, logged with
`protocol=doh`). Set `doh_public=0` in Settings to require authentication
(session cookie or `X-API-Key`) again.

DNS-over-TLS is served on port **853** using the panel domain's Let's
Encrypt certificate (the same one Caddy issued); it starts automatically
once the certificate exists and reloads on renewal. Point DoT clients at
the panel domain.

- **Wire format (RFC 8484):** `POST /dns-query` with
  `Content-Type: application/dns-message` and a raw DNS message body, or
  `GET /dns-query?dns=<base64url>`. Response is
  `application/dns-message`.
- **JSON:** `GET /dns-query?name=example.com&type=A` with
  `Accept: application/dns-json` returns Google-style JSON
  (`Status`, `Question`, `Answer[]` with `name/type/TTL/data`).

## Examples

```bash
# Login (cookie jar) and fetch CSRF token
curl -c cookies.txt -X POST https://panel.example.com/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"…"}'

# Create a zone with an API key
curl -X POST https://panel.example.com/api/v1/zones \
  -H 'X-API-Key: YOUR_KEY' -H 'Content-Type: application/json' \
  -d '{"name":"example.com"}'

# Add an A record
curl -X POST https://panel.example.com/api/v1/zones/1/records \
  -H 'X-API-Key: YOUR_KEY' -H 'Content-Type: application/json' \
  -d '{"name":"www","type":"A","content":"203.0.113.10","ttl":300}'

# DoH JSON query
curl -H 'Accept: application/dns-json' \
  'https://panel.example.com/dns-query?name=example.com&type=A'
```
