# GiksDNS

پنل مدیریت DNS کامل و زیبا برای سرور لینوکس — سرور DNS معتبر (Authoritative)،
ریزالور بازگشتی با پروفایل و بلاک‌لیست، DNS-over-HTTPS، مدیریت سرورهای گیمینگ
با بررسی سلامت و فیل‌اور خودکار، DDNS و API کامل؛ همه در یک پنل وب با نصب
تک‌دستوری و HTTPS خودکار.

> English documentation is below the Persian section.

## نصب سریع (یک دستور)

روی سرور Ubuntu یا Debian با دسترسی root:

```bash
curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh | sudo bash
```

اسکریپت نصب به‌صورت خودکار:

1. در صورت نبود Docker، آن را نصب می‌کند؛
2. پروژه را در `/opt/giksdns` دریافت می‌کند؛
3. دامنهٔ پنل، ایمیل Let's Encrypt و نام کاربری/رمز عبور ادمین را می‌پرسد
   (دامنه می‌تواند خالی بماند؛ در آن صورت پنل موقتاً با HTTP روی IP سرور
   در دسترس است)؛
4. فایل `.env` را با دسترسی `600` می‌سازد و کلید محرمانه تولید می‌کند؛
5. سرویس‌ها را با Docker Compose بالا می‌آورد؛ گواهی TLS دامنهٔ پنل توسط
   Caddy و Let's Encrypt به‌صورت خودکار صادر و تمدید می‌شود.

نصب غیرتعاملی:

```bash
PANEL_DOMAIN=panel.example.com ACME_EMAIL=you@example.com \
ADMIN_USERNAME=admin ADMIN_PASSWORD='یک-رمز-قوی' \
  bash -c "$(curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh)"
```

به‌روزرسانی: `sudo bash update.sh` — حذف: `sudo bash uninstall.sh`
(داده‌ها حفظ می‌شوند؛ `--purge` همه‌چیز را پاک می‌کند).

## پیش‌نیازها

- سرور Ubuntu/Debian (تست‌شده روی نسخه‌های جدید) با دسترسی root؛
- برای HTTPS خودکار: یک دامنه (مثلاً `panel.example.com`) که رکورد A آن
  به IP سرور اشاره کند؛
- باز بودن پورت‌های زیر در فایروال/گروه امنیتی ارائه‌دهنده:
  - `53/udp` و `53/tcp` — DNS
  - `80/tcp` و `443/tcp` (+ `443/udp` برای HTTP/3) — پنل و صدور گواهی
- اگر `systemd-resolved` پورت 53 را اشغال کرده باشد (Stub Listener روی
  `127.0.0.53`)، نصاب خودش آن را آزاد می‌کند (فقط Stub Listener غیرفعال
  می‌شود و ریزالور خود سرور سالم می‌ماند)؛
  خلاصه: `DNSStubListener=no` در
  `/etc/systemd/resolved.conf.d/giksdns.conf` و ری‌استارت سرویس.

## امکانات

- **احراز هویت و دسترسی:** ورود با نام کاربری/رمز، احراز هویت دومرحله‌ای
  TOTP، کاربران با نقش‌های admin / operator / viewer، کلیدهای API.
- **DNS معتبر (Authoritative):** مدیریت Zone و رکوردهای
  A, AAAA, CNAME, MX, TXT, NS, SRV, CAA, PTR, SOA؛ ایمپورت/اکسپورت
  فایل Zone به سبک BIND؛ قالب‌های آمادهٔ رکورد.
- **ریزالور بازگشتی:** پروفایل‌های مختلف برای کلاینت‌ها، بلاک‌لیست دامنه،
  کش پاسخ، کنترل دسترسی با CIDRهای مجاز.
- **DNS-over-HTTPS (DoH):** اندپوینت `/dns-query` با فرمت Wire (RFC 8484)
  و JSON — فقط برای کاربران احراز هویت‌شده.
- **سرورهای گیمینگ:** تعریف سرور بازی، بررسی سلامت دوره‌ای و فیل‌اور
  خودکار بین IPهای پشتیبان.
- **DDNS:** هاست‌های داینامیک با توکن و اندپوینت به‌روزرسانی.
- **داشبورد و گزارش:** آمار کوئری‌ها، لاگ کوئری، لاگ ممیزی (Audit)،
  ابزار Lookup در پنل.
- **پشتیبان‌گیری:** اکسپورت/ری‌استور کامل به‌صورت JSON.
- **API:** REST کامل زیر `/api/v1` — مرجع در [docs/API.md](docs/API.md).

> اسکرین‌شات: به‌زودی اضافه می‌شود. (تصویر ساختگی در این مخزن قرار نمی‌گیرد.)

## معماری

```
                        ┌──────────────────────── سرور ────────────────────────┐
  مرورگر ──HTTPS:443──▶ │  Caddy (TLS خودکار Let's Encrypt)                    │
                        │      │ reverse_proxy                                │
  کلاینت DNS ──53/udp─▶ │      ▼                                              │
             ──53/tcp─▶ │  GiksDNS (Python, فقط کتابخانهٔ استاندارد)          │
                        │    ├─ پنل وب + API        :8080 (فقط داخلی)         │
                        │    ├─ DNS معتبر + ریزالور  :53/udp, :53/tcp          │
                        │    └─ SQLite در Volume داکر (giksdns-data)          │
                        └─────────────────────────────────────────────────────┘
```

پورت پنل (8080) به بیرون منتشر نمی‌شود؛ فقط Caddy از شبکهٔ داخلی Compose
به آن دسترسی دارد.

## نکات امنیتی

- **ریزالور باز نیست:** به‌صورت پیش‌فرض فقط localhost و شبکه‌های خصوصی
  اجازهٔ ریزالو بازگشتی دارند. باز کردن آن به روی کل اینترنت خطر سوءاستفاده
  (Open Resolver / Amplification) دارد؛ با احتیاط و فقط در صورت نیاز
  CIDRهای مجاز را در تنظیمات تغییر دهید.
- **HTTPS خودکار:** Caddy گواهی Let's Encrypt را برای دامنهٔ پنل صادر و
  پیش از انقضا تمدید می‌کند. حالت HTTP بدون دامنه فقط برای راه‌اندازی
  اولیه است.
- **اسرار:** رمز ادمین و `GIKSDNS_SECRET` فقط در فایل `.env` با دسترسی
  `600` نگهداری می‌شوند و هرگز نباید وارد گیت شوند.
- بعد از اولین ورود، احراز هویت دومرحله‌ای را فعال کنید و از داده‌ها
  (اکسپورت پشتیبان در پنل) نسخهٔ پشتیبان بگیرید.

## API (خلاصه)

| بخش | اندپوینت‌ها |
|---|---|
| احراز هویت | `POST /api/v1/auth/login` · `POST /api/v1/auth/logout` · `GET /api/v1/auth/me` |
| داشبورد | `GET /api/v1/dashboard` |
| Zone و رکورد | `GET/POST /api/v1/zones` · `…/zones/{id}/records` · ایمپورت/اکسپورت · قالب‌ها |
| سرور گیمینگ | `GET/POST /api/v1/game-servers` · `POST …/{id}/check` |
| ریزالور | `profiles` · `resolver-clients` · `blocklist` · `settings` |
| DDNS | `ddns-hosts` · `GET /ddns/update?host=&token=&ip=` |
| کاربران و امنیت | `users` · `auth/totp/*` · `api-keys` |
| گزارش و ابزار | `queries` · `audit` · `tools/lookup` |
| پشتیبان | `backup/export` · `backup/restore` |
| DoH | `GET/POST /dns-query` (نیازمند احراز هویت) |

مرجع کامل: [docs/API.md](docs/API.md)

## توسعه

فقط Python 3.12+ لازم است (بدون هیچ وابستگی خارجی):

```bash
GIKSDNS_ADMIN_USERNAME=admin \
GIKSDNS_ADMIN_PASSWORD='dev-password' \
GIKSDNS_SECRET='dev-secret' \
GIKSDNS_DB=./giksdns.db \
GIKSDNS_HTTP_PORT=8080 \
GIKSDNS_DNS_PORT=5353 \
python3 -m app.main
```

اجرای تست‌ها:

```bash
python3 -m unittest discover -s tests -v
```

## نقشهٔ راه (صادقانه)

موارد زیر **در نسخهٔ فعلی وجود ندارند** و برای آینده برنامه‌ریزی شده‌اند:

- DNSSEC (امضا و اعتبارسنجی)
- DNS-over-TLS (DoT)
- کلاسترینگ / همگام‌سازی چند سرور
- Anycast

## مجوز

MIT — فایل [LICENSE](LICENSE) را ببینید.

---

# GiksDNS (English)

A complete, polished DNS panel for a Linux server: authoritative DNS,
recursive resolver with profiles and blocklist, DNS-over-HTTPS, gaming
server health checks with automatic failover, DDNS, and a full REST API —
in one web panel with one-command install and automatic HTTPS.

## Quick install (one command)

On an Ubuntu/Debian server with root access:

```bash
curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh | sudo bash
```

The installer installs Docker if missing, clones the project to
`/opt/giksdns`, asks for the panel domain, Let's Encrypt email and admin
credentials (the domain may be left empty, in which case the panel is
temporarily served over plain HTTP on the server IP), writes a
`chmod 600` `.env` with a generated secret, and starts everything with
Docker Compose. Caddy obtains and renews the Let's Encrypt certificate
for the panel domain automatically.

Non-interactive install:

```bash
PANEL_DOMAIN=panel.example.com ACME_EMAIL=you@example.com \
ADMIN_USERNAME=admin ADMIN_PASSWORD='a-strong-password' \
  bash -c "$(curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh)"
```

Update: `sudo bash update.sh` · Uninstall: `sudo bash uninstall.sh`
(data volume is preserved; `--purge` deletes everything).

## Requirements

- Ubuntu/Debian server with root access;
- For automatic HTTPS: a domain (e.g. `panel.example.com`) whose A record
  points at the server;
- Open ports: `53/udp` + `53/tcp` (DNS), `80/tcp` + `443/tcp`
  (+ `443/udp` for HTTP/3) for the panel and certificate issuance;
- If `systemd-resolved` holds port 53 (stub listener on `127.0.0.53`),
  the installer frees it automatically (only the stub listener is
  disabled; the server's own resolver keeps working).

## Features

- **Auth & access:** username/password login, TOTP two-factor auth,
  users with admin / operator / viewer roles, API keys.
- **Authoritative DNS:** zones and A, AAAA, CNAME, MX, TXT, NS, SRV, CAA,
  PTR, SOA records; BIND-style zone import/export; record templates.
- **Recursive resolver:** per-client profiles, domain blocklist, response
  cache, allowed-CIDR access control.
- **DNS-over-HTTPS:** `/dns-query` with RFC 8484 wire format and JSON,
  authenticated only.
- **Gaming servers:** health checks with automatic failover between
  backend IPs.
- **DDNS:** dynamic hosts with token update endpoint.
- **Dashboard & logs:** query statistics, query log, audit log, in-panel
  lookup tool.
- **Backup:** full JSON export/restore.
- **API:** complete REST API under `/api/v1` — see [docs/API.md](docs/API.md).

> Screenshots: coming soon. (No fake images are shipped in this repo.)

## Architecture

```
                        ┌──────────────────────── server ─────────────────────┐
  browser ──HTTPS:443─▶ │  Caddy (automatic Let's Encrypt TLS)                │
                        │      │ reverse_proxy                                │
  DNS client ─53/udp──▶ │      ▼                                              │
             ─53/tcp──▶ │  GiksDNS (Python, standard library only)            │
                        │    ├─ web panel + API      :8080 (internal only)    │
                        │    ├─ authoritative+resolver :53/udp, :53/tcp       │
                        │    └─ SQLite in Docker volume (giksdns-data)        │
                        └─────────────────────────────────────────────────────┘
```

The panel port (8080) is never published; only Caddy reaches it over the
internal Compose network.

## Security notes

- **Not an open resolver:** by default only localhost and private
  networks may use recursive resolution. Opening it to the whole internet
  risks open-resolver/amplification abuse — change allowed CIDRs in
  Settings only carefully and if you really need to.
- **Automatic HTTPS:** Caddy issues the Let's Encrypt certificate for the
  panel domain and renews it before expiry. The no-domain HTTP mode is
  for first setup only.
- **Secrets:** the admin password and `GIKSDNS_SECRET` live only in
  `.env` (`chmod 600`) and must never be committed to git.
- Enable two-factor authentication after first login and keep backups
  (panel backup export).

## API summary

| Area | Endpoints |
|---|---|
| Auth | `POST /api/v1/auth/login` · `POST /api/v1/auth/logout` · `GET /api/v1/auth/me` |
| Dashboard | `GET /api/v1/dashboard` |
| Zones & records | `GET/POST /api/v1/zones` · `…/zones/{id}/records` · import/export · templates |
| Game servers | `GET/POST /api/v1/game-servers` · `POST …/{id}/check` |
| Resolver | `profiles` · `resolver-clients` · `blocklist` · `settings` |
| DDNS | `ddns-hosts` · `GET /ddns/update?host=&token=&ip=` |
| Users & security | `users` · `auth/totp/*` · `api-keys` |
| Logs & tools | `queries` · `audit` · `tools/lookup` |
| Backup | `backup/export` · `backup/restore` |
| DoH | `GET/POST /dns-query` (authentication required) |

Full reference: [docs/API.md](docs/API.md)

## Development

Only Python 3.12+ is required (no external dependencies):

```bash
GIKSDNS_ADMIN_USERNAME=admin \
GIKSDNS_ADMIN_PASSWORD='dev-password' \
GIKSDNS_SECRET='dev-secret' \
GIKSDNS_DB=./giksdns.db \
GIKSDNS_HTTP_PORT=8080 \
GIKSDNS_DNS_PORT=5353 \
python3 -m app.main
```

Run the tests:

```bash
python3 -m unittest discover -s tests -v
```

## Roadmap (honest)

The following are **not included** in the current release and are planned
for the future:

- DNSSEC (signing and validation)
- DNS-over-TLS (DoT)
- Clustering / multi-server sync
- Anycast

## License

MIT — see [LICENSE](LICENSE).
