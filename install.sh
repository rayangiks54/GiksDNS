#!/usr/bin/env bash
# GiksDNS installer — Ubuntu/Debian, one command:
#
#   curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh | sudo bash
#
# Non-interactive use (all optional):
#   PANEL_DOMAIN=panel.example.com ACME_EMAIL=you@example.com \
#   ADMIN_USERNAME=admin ADMIN_PASSWORD='...' sudo -E bash install.sh
#
# Options:
#   --force   Regenerate .env even if one already exists (new secret/password
#             prompts). Without it, re-running preserves existing secrets.
#   GIKSDNS_INSTALL_DIR=/path   Install location (default /opt/giksdns).
set -euo pipefail

REPO_URL="https://github.com/rayangiks54/GiksDNS.git"
INSTALL_DIR="${GIKSDNS_INSTALL_DIR:-/opt/giksdns}"
FORCE=0
for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    -h|--help) sed -n '2,15p' "$0" 2>/dev/null || true; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

info()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
warn()  { printf '\033[1;33mWARNING:\033[0m %s\n' "$*" >&2; }
die()   { printf '\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- checks ---
[ "$(id -u)" -eq 0 ] || die "Please run as root (sudo bash install.sh)."

if [ -r /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  case "${ID:-}" in
    ubuntu|debian) ;;
    *) warn "Detected '${PRETTY_NAME:-unknown OS}'. GiksDNS is tested on Ubuntu/Debian; continuing anyway." ;;
  esac
else
  warn "Cannot detect OS (/etc/os-release missing); continuing anyway."
fi

# Interactive prompts need a TTY; when piped from curl, stdin is the script,
# so read answers from /dev/tty if available.
TTY=/dev/null
if [ -r /dev/tty ] && [ -w /dev/tty ]; then TTY=/dev/tty; fi
INTERACTIVE=0
[ "$TTY" != /dev/null ] && INTERACTIVE=1

prompt() { # prompt <var> <text> [default]
  local var="$1" text="$2" default="${3:-}" answer=""
  if [ "$INTERACTIVE" -eq 1 ]; then
    if [ -n "$default" ]; then
      printf '%s [%s]: ' "$text" "$default" >"$TTY"
    else
      printf '%s: ' "$text" >"$TTY"
    fi
    IFS= read -r answer <"$TTY" || answer=""
  fi
  [ -z "$answer" ] && answer="$default"
  printf -v "$var" '%s' "$answer"
}

prompt_secret() { # prompt_secret <var> <text>
  local var="$1" text="$2" answer=""
  if [ "$INTERACTIVE" -eq 1 ]; then
    printf '%s: ' "$text" >"$TTY"
    IFS= read -r -s answer <"$TTY" || answer=""
    printf '\n' >"$TTY"
  fi
  printf -v "$var" '%s' "$answer"
}

gen_secret() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 32
  else
    head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'
  fi
}

gen_password() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -base64 24 | tr -d '/+=' | cut -c1-24
  else
    head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n' | cut -c1-24
  fi
}

# ---------------------------------------------------------------- docker ---
if ! command -v docker >/dev/null 2>&1; then
  info "Docker not found — installing via get.docker.com ..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL https://get.docker.com | sh
  elif command -v wget >/dev/null 2>&1; then
    wget -qO- https://get.docker.com | sh
  else
    die "Neither curl nor wget found. Install Docker manually: https://docs.docker.com/engine/install/"
  fi
fi
command -v docker >/dev/null 2>&1 || die "Docker installation failed."
if ! docker compose version >/dev/null 2>&1; then
  die "Docker Compose plugin not found. Install it: https://docs.docker.com/compose/install/linux/"
fi
# Make sure the daemon is up (best effort on systemd hosts).
if command -v systemctl >/dev/null 2>&1; then
  systemctl enable --now docker >/dev/null 2>&1 || true
fi
docker info >/dev/null 2>&1 || die "Docker daemon is not running/reachable."

# ------------------------------------------------------------- get source --
# If we are already inside a checkout, use it; otherwise clone/update.
if [ -f "./docker-compose.yml" ] && [ -f "./Dockerfile" ] && [ -d "./app" ]; then
  INSTALL_DIR="$(pwd)"
  info "Using current checkout: $INSTALL_DIR"
elif [ -d "$INSTALL_DIR/.git" ]; then
  info "Updating existing checkout in $INSTALL_DIR ..."
  git -C "$INSTALL_DIR" pull --ff-only || warn "git pull failed; continuing with existing files."
elif [ -e "$INSTALL_DIR" ] && [ -n "$(ls -A "$INSTALL_DIR" 2>/dev/null)" ]; then
  die "$INSTALL_DIR exists and is not a GiksDNS checkout. Move it aside or set GIKSDNS_INSTALL_DIR."
else
  command -v git >/dev/null 2>&1 || die "git is required to clone GiksDNS. Install it: apt-get install -y git"
  info "Cloning GiksDNS into $INSTALL_DIR ..."
  git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi
cd "$INSTALL_DIR"

# ------------------------------------------------------------------- .env --
GENERATED_PASSWORD=""
if [ -f .env ] && [ "$FORCE" -eq 0 ]; then
  info "Existing .env found — preserving secrets (use --force to regenerate)."
  # Parse (don't source) .env so special chars in passwords stay literal.
  env_get() { sed -n "s/^$1=//p" .env | head -n1; }
  PANEL_DOMAIN="$(env_get PANEL_DOMAIN)"
  ADMIN_USERNAME="$(env_get GIKSDNS_ADMIN_USERNAME)"
  [ -n "$ADMIN_USERNAME" ] || ADMIN_USERNAME="admin"
else
  # Values may come from the environment (non-interactive) or prompts.
  PANEL_DOMAIN="${PANEL_DOMAIN:-}"
  ACME_EMAIL="${ACME_EMAIL:-}"
  ADMIN_USERNAME="${ADMIN_USERNAME:-}"
  ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"

  if [ -z "$PANEL_DOMAIN" ]; then
    prompt PANEL_DOMAIN "Panel domain for HTTPS (e.g. panel.example.com; empty = plain HTTP on server IP)"
  fi
  if [ -n "$PANEL_DOMAIN" ] && [ -z "$ACME_EMAIL" ]; then
    prompt ACME_EMAIL "Email for Let's Encrypt notices (optional)"
  fi
  if [ -z "$ADMIN_USERNAME" ]; then
    prompt ADMIN_USERNAME "Admin username" "admin"
  fi
  if [ -z "$ADMIN_PASSWORD" ]; then
    while :; do
      prompt_secret ADMIN_PASSWORD "Admin password (empty = generate a strong one)"
      if [ -z "$ADMIN_PASSWORD" ]; then
        ADMIN_PASSWORD="$(gen_password)"
        GENERATED_PASSWORD="$ADMIN_PASSWORD"
        break
      fi
      prompt_secret ADMIN_PASSWORD_CONFIRM "Confirm admin password"
      [ "$ADMIN_PASSWORD" = "$ADMIN_PASSWORD_CONFIRM" ] && break
      warn "Passwords do not match, try again."
      ADMIN_PASSWORD=""
    done
  fi

  if [ -n "$PANEL_DOMAIN" ]; then
    CADDYFILE="./Caddyfile"
  else
    CADDYFILE="./Caddyfile.http"
    warn "No panel domain: the panel will be served over plain HTTP."
    warn "Set a domain later for automatic HTTPS (see README)."
  fi

  umask 077
  cat > .env <<EOF
# Generated by install.sh on $(date -u +%Y-%m-%dT%H:%M:%SZ). Keep secret (chmod 600).
PANEL_DOMAIN=$PANEL_DOMAIN
ACME_EMAIL=$ACME_EMAIL
CADDYFILE=$CADDYFILE
GIKSDNS_PANEL_DOMAIN=$PANEL_DOMAIN
GIKSDNS_ADMIN_USERNAME=$ADMIN_USERNAME
GIKSDNS_ADMIN_PASSWORD=$ADMIN_PASSWORD
GIKSDNS_SECRET=$(gen_secret)
EOF
  chmod 600 .env
  info "Wrote .env (chmod 600)."
fi

# ------------------------------------------------------------ sanity checks -
# Warn (never fail) if the panel domain does not resolve to this server yet:
# Let's Encrypt issuance will fail until DNS points here.
if [ -n "${PANEL_DOMAIN:-}" ]; then
  SERVER_IP="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || true)"
  RESOLVED=""
  if command -v dig >/dev/null 2>&1; then
    RESOLVED="$(dig +short A "$PANEL_DOMAIN" 2>/dev/null | head -n1 || true)"
  fi
  if [ -z "$RESOLVED" ] && command -v getent >/dev/null 2>&1; then
    RESOLVED="$(getent ahostsv4 "$PANEL_DOMAIN" 2>/dev/null | awk '{print $1; exit}' || true)"
  fi
  if [ -z "$RESOLVED" ]; then
    warn "$PANEL_DOMAIN does not resolve yet. Create an A record pointing to this server"
    warn "(${SERVER_IP:-its public IP}) or HTTPS certificate issuance will fail."
  elif [ -n "$SERVER_IP" ] && [ "$RESOLVED" != "$SERVER_IP" ]; then
    warn "$PANEL_DOMAIN resolves to $RESOLVED, but this server's public IP looks like $SERVER_IP."
    warn "HTTPS issuance will fail until the A record points here."
  else
    info "$PANEL_DOMAIN resolves to $RESOLVED — good for HTTPS."
  fi
fi

# Ports 53/80/443 must be free (our own containers from a previous run are OK).
check_port() { # check_port <port> <proto>
  local port="$1" proto="$2" out=""
  if command -v ss >/dev/null 2>&1; then
    if [ "$proto" = udp ]; then out="$(ss -lunH "sport = :$port" 2>/dev/null || true)"
    else out="$(ss -ltnH "sport = :$port" 2>/dev/null || true)"; fi
  fi
  if [ -n "$out" ]; then
    if printf '%s' "$out" | grep -q '127.0.0.53'; then
      warn "Port $port/$proto is used by systemd-resolved's stub listener (127.0.0.53)."
      warn "Free it before starting GiksDNS, e.g.:"
      warn "  sudo mkdir -p /etc/systemd/resolved.conf.d"
      warn "  printf '[Resolve]\\nDNSStubListener=no\\n' | sudo tee /etc/systemd/resolved.conf.d/giksdns.conf"
      warn "  sudo systemctl restart systemd-resolved"
      warn "  # and point /etc/resolv.conf at a real resolver if it symlinks to the stub"
    else
      warn "Port $port/$proto already has a listener:"
      printf '%s\n' "$out" >&2
      warn "GiksDNS may fail to start until that service is stopped."
    fi
  fi
}
# Skip port warnings if our stack is already running (re-run case).
if ! docker compose ps --status running 2>/dev/null | grep -q giksdns; then
  check_port 53 udp
  check_port 53 tcp
  check_port 80 tcp
  check_port 443 tcp
fi

# Open firewall ports if ufw is active.
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -qi '^Status: active'; then
  info "ufw is active — opening 53/udp, 53/tcp, 80/tcp, 443/tcp, 443/udp ..."
  ufw allow 53/udp >/dev/null || true
  ufw allow 53/tcp >/dev/null || true
  ufw allow 80/tcp >/dev/null || true
  ufw allow 443/tcp >/dev/null || true
  ufw allow 443/udp >/dev/null || true
fi

# ------------------------------------------------------------------ start --
info "Building and starting GiksDNS (docker compose up -d --build) ..."
docker compose up -d --build

info "Waiting for the panel to become healthy ..."
HEALTHY=0
for _ in $(seq 1 30); do
  if docker compose exec -T app python -c \
      "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/v1/health', timeout=3)" \
      >/dev/null 2>&1; then
    HEALTHY=1; break
  fi
  sleep 2
done
[ "$HEALTHY" -eq 1 ] || warn "Panel did not report healthy yet. Check: docker compose logs -f (in $INSTALL_DIR)"

# ----------------------------------------------------------------- report --
SERVER_IP="${SERVER_IP:-$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')}"
echo
info "GiksDNS is installed in $INSTALL_DIR"
if [ -n "${PANEL_DOMAIN:-}" ]; then
  echo "  Panel:    https://$PANEL_DOMAIN   (certificate is issued automatically; first load may take ~a minute)"
else
  echo "  Panel:    http://${SERVER_IP:-<server-ip>}   (plain HTTP — add a domain for HTTPS)"
fi
echo "  Username: ${ADMIN_USERNAME:-admin}"
if [ -n "$GENERATED_PASSWORD" ]; then
  echo "  Password: $GENERATED_PASSWORD   <-- generated; save it now, it is not shown again"
fi
cat <<'EOF'

Next steps:
  1. Log in and enable two-factor authentication (Settings / Profile).
  2. Add your first zone, then point your domain's NS records at this
     server (create glue/A records for ns1.<your-domain> -> server IP at
     your registrar).
  3. Resolver clients: by default only localhost/private networks may use
     recursive resolution. Adjust allowed CIDRs in Settings if needed —
     do not open it to the whole internet (open-resolver abuse risk).
  4. Update later with:  sudo bash update.sh   (in the install directory)
EOF
