# GiksDNS API Reference

Base URL: `https://<panel-domain>` (or `http://<server-ip>` in no-domain
mode). This covers the HTTP API as of v0.6.0. The `giksdns` terminal menu on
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
2. **API key** — send `X-API-Key: <key>` on any request. API keys are
   created in the panel (`/api/v1/api-keys`); the full key is shown only
   once at creation. API-key requests do not need a CSRF token.

If the user has TOTP two-factor authentication enabled, login requires the
`totp` field with a current 6-digit code.

### Roles

| Role | Permissions |
|---|---|
| `admin` | Everything, including users, settings, backup restore |
| `operator` | Manage zones/records, game servers, DDNS, blocklist, profiles |
| `viewer` | Read-only access to panel data |

Requests that exceed the caller's role return `403`.

## Error format

Errors are JSON with a machine-readable `error` code and a human-readable
`message`:

```json
{ "error": "not_found", "message": "Zone not found" }
```

Common status codes: `400` validation error, `401` not authenticated /
bad credentials, `403` insufficient role or bad CSRF token, `404` not
found, `409` conflict (e.g. duplicate zone/record), `429` rate limited,
`500` internal error.

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/health` | none | `{"status":"ok","version":"0.6.0"}` — used by Docker healthcheck |

## Auth

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Body `{"username","password","totp"?}` → session cookie + `{"user":{…},"csrf_token":"…"}` |
| POST | `/api/v1/auth/logout` | Ends the session |
| GET | `/api/v1/auth/me` | Current user, role, TOTP status, CSRF token |
| POST | `/api/v1/auth/totp/setup` | Start TOTP enrollment → `{"secret","otpauth_url"}` (scan with an authenticator app) |
| POST | `/api/v1/auth/totp/enable` | Body `{"code"}` — confirm and enable 2FA |
| POST | `/api/v1/auth/totp/disable` | Body `{"password"}` (and `code` if required) — disable 2FA |

## Dashboard

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/dashboard` | Totals (zones, records, game servers, DDNS hosts), query counts (24h), top domains/clients, plus `system` (see below) and `analytics` (24h) summaries |
| GET | `/api/v1/analytics?hours=24` | `{totals:{queries,blocked,cache_hits,unique_clients,avg_latency_ms}, by_protocol, by_result, by_qtype, top_domains, top_clients, top_traffic_users:[{username,name,traffic_bytes,traffic_used_bytes,traffic_limit_gb,traffic_percent,quota_exceeded}], hourly:[{ts,count,blocked}], latency:{avg,p95}}` |
| GET | `/api/v1/system` | `{version, uptime_s, public_ip, panel_domain, doh_url, dot_host, dns_port, dot_enabled, doh_public, public_resolver, cache:{size,hits,misses,hit_rate}, upstreams:[{ip,latency_ms,ok,queries,errors}], rate_limited, blocklist:{remote_count,custom_count,last_update}}` |
| POST | `/api/v1/upstreams/test` | Body `{"upstreams":["1.1.1.1",…]}` → `{results:[{ip,ok,latency_ms}]}` (real DNS query to each) |
| GET | `/metrics` | Prometheus text format (auth required): query/blocked/cache/rate-limit counters, cache/blocklist gauges, per-upstream latency |

## Zones & records

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/zones` | List zones |
| POST | `/api/v1/zones` | Create zone `{"name":"example.com", …}` (SOA/NS defaults applied) |
| GET | `/api/v1/zones/{id}` | Zone details incl. SOA |
| PUT/PATCH | `/api/v1/zones/{id}` | Update zone settings (SOA fields, enabled, …) |
| DELETE | `/api/v1/zones/{id}` | Delete zone and its records |
| GET | `/api/v1/zones/{id}/records` | List records (optional `?type=A&search=www`) |
| POST | `/api/v1/zones/{id}/records` | Create record `{"name","type","value","ttl","priority"?}` — types: A, AAAA, CNAME, MX, TXT, NS, SRV, CAA, PTR |
| PUT/PATCH | `/api/v1/zones/{id}/records/{record_id}` | Update record |
| DELETE | `/api/v1/zones/{id}/records/{record_id}` | Delete record |
| POST | `/api/v1/zones/{id}/import` | Import BIND-style zone file text (`{"content":"…"}` or raw text body) |
| GET | `/api/v1/zones/{id}/export` | Download BIND-style zone file (`text/plain`) |
| GET | `/api/v1/templates` | List record templates |
| POST | `/api/v1/zones/{id}/apply-template` | Apply a template `{"template":"…"}` to the zone |

Record notes: `name` is relative to the zone (`@` = apex). `priority`
applies to MX/SRV. Values are validated per type (e.g. A must be an IPv4
address, CNAME cannot coexist with other types at the same name).

## Game servers

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/game-servers` | List game servers with health status and active backend |
| POST | `/api/v1/game-servers` | Create `{"name","hostname","zone_id"?,"backends":["1.2.3.4",…],"check_type","check_port","check_interval"}` |
| GET | `/api/v1/game-servers/{id}` | Details incl. recent check results |
| PUT/PATCH | `/api/v1/game-servers/{id}` | Update (backends, check settings, enabled) |
| DELETE | `/api/v1/game-servers/{id}` | Delete |
| POST | `/api/v1/game-servers/{id}/check` | Run a health check now; failover switches the DNS answer to the first healthy backend |

## Resolver: settings, profiles, clients, blocklist

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/settings` | Server settings: `public_resolver`, `doh_public`, `dot_enabled`, `allowed_cidrs`, `upstreams`, `blocklist_urls`, `rate_limit_qps`, `rate_limit_burst`, `block_response`, `log_retention`, `cache_enabled`, `cache_max_entries`, `cache_min_ttl`, `cache_max_ttl`, … (unknown keys preserved) |
| PUT | `/api/v1/settings` | Update settings (admin; null = blank/keep). Since v0.2.0 the resolver is **public by default** (`allowed_cidrs=0.0.0.0/0,::/0`) with anti-abuse guards (per-IP rate limits, ANY refusal, UDP truncation); set `public_resolver:false` or restrict `allowed_cidrs` to make it private. |
| GET/POST | `/api/v1/profiles` | Resolver profiles (e.g. default / family / gaming): blocklist on/off, upstream choice, cache behaviour |
| GET/PUT/DELETE | `/api/v1/profiles/{id}` | Profile details / update / delete |
| GET/POST | `/api/v1/resolver-clients` | Map client IPs/CIDRs to a profile; fields `name, cidr, profile_id, rate_limit_qps, note, enabled` (nulls allowed for optional fields; disabled clients are refused, `rate_limit_qps` overrides the global limit) |
| PUT/DELETE | `/api/v1/resolver-clients/{id}` | Update / delete client mapping (same fields) |
| GET | `/api/v1/blocklist` | List blocked domains (paginated, `?search=`) |
| POST | `/api/v1/blocklist` | Add domain `{"domain":"ads.example.com"}` |
| DELETE | `/api/v1/blocklist/{id}` | Remove entry |
| POST | `/api/v1/blocklist/refresh` | Fetch `blocklist_urls` now (admin) → `{count, remote_count, errors, updated}`; failures are reported, previous list kept. Auto-refresh runs in the background every `blocklist_refresh_hours`. |

## Subscribers, portal & SmartDNS (v0.3.0)

Subscribers are end users of the DNS service, separate from panel users.
The owner creates them in the panel; they sign in at the portal page
(`GET /portal`) and register their current IP.

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/subscribers` | List / create (admin). Body `{username,password,name?,enabled?,expires_at?|expires?,max_ips?,note?,traffic_limit_gb?,traffic_period_days?}`. Rows: `{id,username,name,enabled,expires_at,expires,max_ips,note,ips:[{id,ip,label,created_at,last_seen}],query_count_24h,queries_24h,sni_bytes_24h,traffic_bytes_24h,traffic_limit_gb,traffic_period_days,traffic_used_bytes,traffic_remaining_bytes,traffic_percent,quota_exceeded}` (never the password hash). `traffic_limit_gb:0` = unlimited (the default); `traffic_remaining_bytes`/`traffic_percent` are `null` when unlimited |
| GET/PUT/DELETE | `/api/v1/subscribers/{id}` | Details / partial update (admin; `{enabled}` alone works, blank/omitted password keeps the old one) / delete |
| POST | `/api/v1/subscribers/{id}/reset-password` | Body `{password}` (admin); also ends portal sessions |
| POST | `/api/v1/subscribers/{id}/traffic/reset` | Admin. Zeroes the subscriber's routed-traffic counter for the current period and clears `quota_exceeded` → the updated subscriber row (or `{ok:true,...}` with the traffic fields) |
| GET | `/api/v1/subscribers/{id}/ips` | Registered IPs |
| DELETE | `/api/v1/subscribers/{id}/ips/{ip_id}` | Remove a registered IP |
| POST | `/api/v1/portal/login` | Public, rate-limited. Body `{username,password}` → httpOnly `giksdns_portal` cookie. Errors: `401 unauthorized`, `403 subscriber_disabled`, `403 subscriber_expired`, `429 rate_limited` |
| POST | `/api/v1/portal/logout` | Ends the portal session |
| GET | `/api/v1/portal/me` | `{subscriber:{username,name,enabled,expires_at,max_ips}, current_ip, ip_registered, ips, dns:{ipv4,doh_url,dot_host}, access_mode, smartdns_enabled, sni_proxy_enabled}`. `current_ip` is the real client IP (first `X-Forwarded-For` hop; Caddy overwrites it from PROXY protocol) |
| GET | `/api/v1/portal/status` | `{current_ip, registered, ip_registered, recent_queries:[enriched query rows incl. qname,qtype,ts,result,username,category], recent_queries_count, smart_test_domain, access_mode, smartdns_enabled}` |
| POST | `/api/v1/portal/register-ip` | Register the caller's current IP, body `{label?}`. `409 ip_bound_conflict` if bound to another subscriber, `409 max_ips` at the limit, `403` disabled/expired |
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
| GET | `/api/v1/portal/api/usage` | Portal session required → `{today:{queries,blocked},last_7_days:[{date,queries,blocked}],top_domains:[{qname,count}],quota:{traffic_limit_gb,traffic_period_days,traffic_used_bytes,traffic_remaining_bytes,traffic_percent,quota_exceeded}}` for the subscriber's registered IPs. The portal draws its usage bar from `quota`; `traffic_remaining_bytes`/`traffic_percent` are `null` when unlimited |

## DDNS

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/ddns-hosts` | List / create DDNS hosts (response includes the host token, shown once) |
| PUT/DELETE | `/api/v1/ddns-hosts/{id}` | Update / delete host |
| POST | `/api/v1/ddns-hosts/{id}/regenerate-token` | Issue a new token |
| GET | `/ddns/update?host=<hostname>&token=<token>&ip=<ipv4>` | Public update endpoint (token-authenticated). `ip` may be omitted to use the caller's IP. Returns plain text (`good <ip>` / `nochg <ip>` / error). |

Example (router/cron):

```bash
curl "https://panel.example.com/ddns/update?host=home.example.com&token=YOUR_TOKEN"
```

## Users & API keys (admin)

| Method | Path | Description |
|---|---|---|
| GET/POST | `/api/v1/users` | List / create users `{"username","password","role"}` |
| PUT/DELETE | `/api/v1/users/{id}` | Update role/password / delete user |
| GET/POST | `/api/v1/api-keys` | List keys (metadata only) / create key — full key returned once |
| DELETE | `/api/v1/api-keys/{id}` | Revoke key |

## Logs & tools

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/queries` | DNS query log, newest first. Rows are enriched with `username`/`subscriber_name` (subscriber who registered `client_ip`, else `null`) and `category`: `blocked`\|`refused`\|`smart`\|`cache`\|`error`\|`normal`. Filters: `?limit=` (≤1000), `?category=`, `?q=`/`?search=` (qname, client IP, username), `?client_ip=`, `?blocked=1`. Live-tail mode: `?after_id=<id>` returns rows with `id > after_id` in ascending order (limit ≤500) plus `last_id` |
| GET | `/api/v1/events` | **Live log (Server-Sent Events)**, session or API-key auth. Sends `hello` `{server_time,last_query_id,last_sni_id}`, then `query` events (enriched rows as above, `id: q-<id>`) and `sni` events `{id,ts,client_ip,username,subscriber_name,domain,bytes_up,bytes_down,duration_ms,result}` (`id: s-<id>`), heartbeat comment every 15 s. Resume without duplicates via `?after_id=&after_sni_id=` or the `Last-Event-ID` header; without a cursor only new rows stream. Max 20 concurrent streams (503 beyond) |
| GET | `/api/v1/audit` | Audit log of panel/API actions (admin) |
| POST | `/api/v1/tools/lookup` | DNS lookup `{"name":"example.com","type":"A","server"?:"8.8.8.8"}` → answers with TTLs |

## Backup

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/backup/export` | Download full backup JSON (zones, records, users*, settings, profiles, blocklist, DDNS, game servers) |
| POST | `/api/v1/backup/restore` | Restore from backup JSON (admin; replaces current data — take a fresh export first) |

\* Password hashes/TOTP secrets are handled according to the backup format;
treat backup files as secrets.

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
  -d '{"name":"www","type":"A","value":"203.0.113.10","ttl":300}'

# DoH JSON query
curl -H 'Accept: application/dns-json' \
  'https://panel.example.com/dns-query?name=example.com&type=A'
```
