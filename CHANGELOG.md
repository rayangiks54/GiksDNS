# Changelog

All notable changes to GiksDNS are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versions
follow [Semantic Versioning](https://semver.org/).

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
