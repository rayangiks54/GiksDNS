#!/usr/bin/env bash
# GiksDNS updater: pull latest code, rebuild, restart.
# Data (zones, users, settings) lives in the giksdns-data volume and the
# .env file is left untouched, so updates preserve everything.
#
#   sudo bash update.sh            # from the install dir, or anywhere
#   GIKSDNS_INSTALL_DIR=/path sudo -E bash update.sh
set -euo pipefail

INSTALL_DIR="${GIKSDNS_INSTALL_DIR:-/opt/giksdns}"
# Prefer the current directory if it is a checkout.
if [ -f "./docker-compose.yml" ] && [ -d "./app" ]; then
  INSTALL_DIR="$(pwd)"
fi
[ -f "$INSTALL_DIR/docker-compose.yml" ] || {
  echo "ERROR: no GiksDNS install found in $INSTALL_DIR" >&2; exit 1; }
cd "$INSTALL_DIR"

if [ -d .git ]; then
  echo "==> Pulling latest code ..."
  git pull --ff-only
else
  echo "==> Not a git checkout; rebuilding from current files."
fi

# v0.2.0+: make sure the public DNS IP is recorded for panel/summary.
if [ -f .env ] && ! grep -q '^GIKSDNS_PUBLIC_IP=.' .env; then
  PUBLIC_IP="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')"
  if [ -n "$PUBLIC_IP" ]; then
    if grep -q '^GIKSDNS_PUBLIC_IP=' .env; then
      sed -i "s|^GIKSDNS_PUBLIC_IP=.*|GIKSDNS_PUBLIC_IP=$PUBLIC_IP|" .env
    else
      printf 'GIKSDNS_PUBLIC_IP=%s\n' "$PUBLIC_IP" >> .env
    fi
    echo "==> Recorded GIKSDNS_PUBLIC_IP=$PUBLIC_IP in .env"
  fi
fi
echo "==> Note: v0.2.0 also publishes DNS-over-TLS on 853/tcp — open it in"
echo "    your provider firewall if you want DoT clients to reach it."
echo "==> Note: v0.3.0 moves host 80/443 to the app (SmartDNS SNI relay);"
echo "    Caddy becomes internal-only. Panel HTTPS/ACME keep working via"
echo "    the relay. Keep 80/tcp and 443/tcp open in your provider firewall."

if [ -n "${NO_COLOR:-}" ] || [ "${TERM:-}" = "dumb" ] || [ ! -t 1 ]; then
  ok()   { printf '  [ok] %s\n' "$*"; }
  warn() { printf 'WARNING: %s\n' "$*" >&2; }
else
  ok()   { printf '\033[1;32m  [ok]\033[0m %s\n' "$*"; }
  warn() { printf '\033[1;33mWARNING:\033[0m %s\n' "$*" >&2; }
fi

# ------------------------------------------------------- giksdns command --
# Install the `giksdns` terminal menu and a small SSH login banner.
# The MOTD script only reads .env/VERSION — no docker calls, so login
# never hangs on a wedged daemon.
install_cli_and_motd() {
  if [ -f "$INSTALL_DIR/cli/giksdns" ]; then
    if install -m 0755 "$INSTALL_DIR/cli/giksdns" /usr/local/bin/giksdns 2>/dev/null; then
      ok "Management command installed: giksdns"
    else
      warn "Could not install the giksdns command to /usr/local/bin."
    fi
  fi
  if [ -d /etc/update-motd.d ]; then
    local quoted_dir
    quoted_dir="$(printf '%s' "$INSTALL_DIR" | sed "s/'/'\\\\''/g; s/^/'/; s/\$/'/")"
    cat > /etc/update-motd.d/99-giksdns <<MOTD
#!/bin/sh
# GiksDNS login banner — reads only .env/VERSION, no docker calls.
DIR=$quoted_dir
DOMAIN=""
[ -f "\$DIR/.env" ] && DOMAIN=\$(sed -n 's/^PANEL_DOMAIN=//p' "\$DIR/.env" | tail -n 1 | tr -d '\r')
VER=""
[ -f "\$DIR/VERSION" ] && VER=\$(tr -d ' \t\r\n' < "\$DIR/VERSION")
if [ -n "\${NO_COLOR:-}" ]; then
  printf '  GiksDNS %s\n' "\$VER"
  [ -n "\$DOMAIN" ] && printf '  Panel: https://%s\n' "\$DOMAIN"
  printf '  Manage this server: run giksdns\n'
else
  printf '\033[1;38;5;99m  GiksDNS\033[0m %s\n' "\$VER"
  [ -n "\$DOMAIN" ] && printf '  Panel: \033[38;5;51mhttps://%s\033[0m\n' "\$DOMAIN"
  printf '  Manage this server: run \033[1mgiksdns\033[0m\n'
fi
MOTD
    chmod 0755 /etc/update-motd.d/99-giksdns 2>/dev/null || true
  fi
}
install_cli_and_motd || warn "refreshing the giksdns command failed."

echo "==> Rebuilding and restarting ..."
docker compose up -d --build

echo "==> Waiting for health ..."
for _ in $(seq 1 30); do
  if docker compose exec -T app python -c \
      "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/v1/health', timeout=3)" \
      >/dev/null 2>&1; then
    echo "==> GiksDNS is healthy. Version: $(cat VERSION 2>/dev/null || echo unknown)"
    echo "==> Manage the server any time with the `giksdns` command."
    # Clean up dangling images from previous builds (best effort).
    docker image prune -f >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 2
done
echo "WARNING: panel did not report healthy yet. Check: docker compose logs -f" >&2
exit 1
