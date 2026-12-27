# Changelog

All notable changes to GiksDNS are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versions
follow [Semantic Versioning](https://semver.org/).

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
