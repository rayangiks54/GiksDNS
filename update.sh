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

echo "==> Rebuilding and restarting ..."
docker compose up -d --build

echo "==> Waiting for health ..."
for _ in $(seq 1 30); do
  if docker compose exec -T app python -c \
      "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/v1/health', timeout=3)" \
      >/dev/null 2>&1; then
    echo "==> GiksDNS is healthy. Version: $(cat VERSION 2>/dev/null || echo unknown)"
    # Clean up dangling images from previous builds (best effort).
    docker image prune -f >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 2
done
echo "WARNING: panel did not report healthy yet. Check: docker compose logs -f" >&2
exit 1
