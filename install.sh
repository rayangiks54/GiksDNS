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

# Wrap everything in main(): when run as `curl ... | bash`, bash reads the
# script from stdin incrementally and child commands can consume the rest
# of the script, causing partial/mangled execution. A function body is
# parsed completely before it runs, so stdin consumption cannot corrupt it.
main() {

REPO_URL="https://github.com/rayangiks54/GiksDNS.git"
INSTALL_DIR="${GIKSDNS_INSTALL_DIR:-/opt/giksdns}"
case "$INSTALL_DIR" in /*) ;; *) INSTALL_DIR="$(pwd)/$INSTALL_DIR" ;; esac
FORCE=0
for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    -h|--help)
      cat <<'USAGE'
GiksDNS installer - Ubuntu/Debian, one command:
  curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh | sudo bash
Options:
  --force   Regenerate .env even if one already exists.
  GIKSDNS_INSTALL_DIR=/path   Install location (default /opt/giksdns).
Non-interactive: PANEL_DOMAIN, ACME_EMAIL, ADMIN_USERNAME, ADMIN_PASSWORD.
USAGE
      exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

if [ -n "${NO_COLOR:-}" ] || [ "${TERM:-}" = "dumb" ] || [ ! -t 1 ]; then
  info()  { printf '==> %s\n' "$*"; }
  ok()    { printf '  [ok] %s\n' "$*"; }
  step()  { printf '\n> %s\n' "$*"; }
  warn()  { printf 'WARNING: %s\n' "$*" >&2; }
  die()   { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
else
  info()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
  ok()    { printf '\033[1;32m  [ok]\033[0m %s\n' "$*"; }
  step()  { printf '\n\033[1;36m> %s\033[0m\n' "$*"; }
  warn()  { printf '\033[1;33mWARNING:\033[0m %s\n' "$*" >&2; }
  die()   { printf '\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }
fi

banner() {
  if [ -n "${NO_COLOR:-}" ] || [ "${TERM:-}" = "dumb" ] || [ "${COLUMNS:-80}" -lt 62 ] 2>/dev/null; then
    printf '  GiksDNS\n'
    printf '  DNS panel for gaming and everything else - automatic HTTPS, SmartDNS, live log\n\n'
    return 0
  fi
  # Blurple -> violet -> cyan gradient, one shade per line.
  local line colors="99 105 111 117 123 51" color
  exec 3<<'EOF'
   ██████╗ ██╗██╗  ██╗███████╗██████╗ ███╗   ██╗███████╗
  ██╔════╝ ██║██║ ██╔╝██╔════╝██╔══██╗████╗  ██║██╔════╝
  ██║  ███╗██║█████╔╝ ███████╗██║  ██║██╔██╗ ██║███████╗
  ██║   ██║██║██╔═██╗ ╚════██║██║  ██║██║╚██╗██║╚════██║
  ╚██████╔╝██║██║  ██╗███████║██████╔╝██║ ╚████║███████║
   ╚═════╝ ╚═╝╚═╝  ╚═╝╚══════╝╚═════╝ ╚═╝  ╚═══╝╚══════╝
EOF
  for color in $colors; do
    IFS= read -r line <&3 || break
    printf '\033[1;38;5;%dm%s\033[0m\n' "$color" "$line"
  done
  exec 3<&-
  printf '\033[2m  DNS panel for gaming and everything else - automatic HTTPS, SmartDNS, live log\033[0m\n\n'
}

# ---------------------------------------------------------------- checks ---
[ "$(id -u)" -eq 0 ] || die "Please run as root (sudo bash install.sh)."
banner

# Ensure the hostname resolves locally (avoids sudo warnings on some VPS images).
HOSTNAME_SHORT="$(hostname -s 2>/dev/null || true)"
if [ -n "$HOSTNAME_SHORT" ] && ! grep -qwF "$HOSTNAME_SHORT" /etc/hosts 2>/dev/null; then
  printf '127.0.1.1 %s\n' "$HOSTNAME_SHORT" >> /etc/hosts || true
fi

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
# /dev/tty can pass -r/-w yet fail to open (no controlling terminal:
# cron, CI, ssh without -t). Actually try opening it.
if (exec 3<>/dev/tty) 2>/dev/null; then TTY=/dev/tty; fi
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

# -------------------------------------------------------------- validation --
valid_username() { printf '%s' "$1" | grep -Eq '^[A-Za-z0-9][A-Za-z0-9_.-]{2,31}$'; }
valid_domain() {
  [ -z "$1" ] && return 0
  printf '%s' "$1" | grep -Eq '^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$'
}
valid_email() {
  [ -z "$1" ] && return 0
  printf '%s' "$1" | grep -Eq '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
}
trim() { printf '%s' "$1" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//'; }
# Quote a value for .env only when it needs it (spaces, #, $, quotes...),
# so docker compose reads passwords with special characters literally.
env_quote() {
  case "$1" in
    ''|*[[:space:]#$\'\"\\]*)
      local esc="$1"
      esc="${esc//\\/\\\\}"
      esc="${esc//\"/\\\"}"
      esc="${esc//\$/\\$}"
      printf '"%s"' "$esc" ;;
    *) printf '%s' "$1" ;;
  esac
}
valid_ipv4() {
  printf '%s' "$1" | grep -Eq '^([0-9]{1,3}\.){3}[0-9]{1,3}$' || return 1
  local IFS=. a
  set -- $1
  for a in "$@"; do [ "$a" -le 255 ] 2>/dev/null || return 1; done
}

# ---------------------------------------------------------------- docker ---
if ! command -v docker >/dev/null 2>&1; then
  info "Docker not found — installing via get.docker.com ..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL https://get.docker.com </dev/null | sh
  elif command -v wget >/dev/null 2>&1; then
    wget -qO- https://get.docker.com </dev/null | sh
  else
    die "Neither curl nor wget found. Install Docker manually: https://docs.docker.com/engine/install/"
  fi
fi
command -v docker >/dev/null 2>&1 || die "Docker installation failed."
if ! docker compose version </dev/null >/dev/null 2>&1; then
  die "Docker Compose plugin not found. Install it: https://docs.docker.com/compose/install/linux/"
fi
# Make sure the daemon is up (best effort on systemd hosts).
if command -v systemctl >/dev/null 2>&1; then
  systemctl enable --now docker </dev/null >/dev/null 2>&1 || true
fi
docker info </dev/null >/dev/null 2>&1 || die "Docker daemon is not running/reachable."

# ------------------------------------------------------------- get source --
# If we are already inside a checkout, use it; otherwise clone/update.
if [ -f "./docker-compose.yml" ] && [ -f "./Dockerfile" ] && [ -d "./app" ]; then
  INSTALL_DIR="$(pwd)"
  info "Using current checkout: $INSTALL_DIR"
  if [ -d "./.git" ] && [ "${GIKSDNS_NO_UPDATE:-0}" != 1 ]; then
    info "Updating checkout ..."
    git pull --ff-only </dev/null || warn "git pull failed; continuing with existing files."
  fi
elif [ -d "$INSTALL_DIR/.git" ]; then
  info "Updating existing checkout in $INSTALL_DIR ..."
  git -C "$INSTALL_DIR" pull --ff-only </dev/null || warn "git pull failed; continuing with existing files."
elif [ -e "$INSTALL_DIR" ] && [ -n "$(ls -A "$INSTALL_DIR" 2>/dev/null)" ]; then
  die "$INSTALL_DIR exists and is not a GiksDNS checkout. Move it aside or set GIKSDNS_INSTALL_DIR."
else
  command -v git >/dev/null 2>&1 || die "git is required to clone GiksDNS. Install it: apt-get install -y git"
  info "Cloning GiksDNS into $INSTALL_DIR ..."
  git clone --depth 1 "$REPO_URL" "$INSTALL_DIR" </dev/null
fi
cd "$INSTALL_DIR"

# Public IP: this server becomes the DNS server others connect to, so the
# address is stored in .env (GIKSDNS_PUBLIC_IP) and shown in the summary.
detect_public_ip() {
  local ip
  ip="$(curl -fsS --max-time 5 https://api.ipify.org </dev/null 2>/dev/null || true)"
  ip="$(trim "$ip")"
  if valid_ipv4 "$ip"; then printf '%s' "$ip"; return 0; fi
  ip="$(hostname -I 2>/dev/null | awk '{print $1}')"
  if valid_ipv4 "$ip"; then printf '%s' "$ip"; return 0; fi
  return 1
}
SERVER_IP="$(detect_public_ip || true)"

# ------------------------------------------------------------------- .env --
GENERATED_PASSWORD=""
if [ -f .env ] && [ "$FORCE" -eq 0 ]; then
  info "Existing .env found — preserving secrets (use --force to regenerate)."
  # Parse (don't source) .env so special chars in passwords stay literal.
  env_get() { sed -n "s/^$1=//p" .env | tail -n 1 | tr -d '\r' | sed 's/^"//; s/"$//'; }
  PANEL_DOMAIN="$(env_get PANEL_DOMAIN)"
  ACME_EMAIL="$(env_get ACME_EMAIL)"
  ADMIN_USERNAME="$(env_get GIKSDNS_ADMIN_USERNAME)"
  [ -n "$ADMIN_USERNAME" ] || ADMIN_USERNAME="admin"
  # Keep the Caddyfile selection correct (older installs could point at a
  # config that crash-loops when ACME_EMAIL is empty).
  if [ -n "$PANEL_DOMAIN" ] && [ -n "$ACME_EMAIL" ]; then DESIRED_CADDYFILE="./Caddyfile.email"
  elif [ -n "$PANEL_DOMAIN" ]; then DESIRED_CADDYFILE="./Caddyfile"
  else DESIRED_CADDYFILE="./Caddyfile.http"; fi
  if [ "$(env_get CADDYFILE)" != "$DESIRED_CADDYFILE" ]; then
    if grep -q '^CADDYFILE=' .env; then
      sed -i "s|^CADDYFILE=.*|CADDYFILE=$DESIRED_CADDYFILE|" .env
    else
      printf 'CADDYFILE=%s\n' "$DESIRED_CADDYFILE" >> .env
    fi
    info "Updated CADDYFILE in .env to $DESIRED_CADDYFILE"
  fi
  # Keep the two domain keys in step; the app and Caddy read different ones.
  if [ "$(env_get GIKSDNS_PANEL_DOMAIN)" != "$PANEL_DOMAIN" ]; then
    if grep -q '^GIKSDNS_PANEL_DOMAIN=' .env; then
      sed -i "s|^GIKSDNS_PANEL_DOMAIN=.*|GIKSDNS_PANEL_DOMAIN=$PANEL_DOMAIN|" .env
    else
      printf 'GIKSDNS_PANEL_DOMAIN=%s\n' "$PANEL_DOMAIN" >> .env
    fi
  fi
  chmod 600 .env 2>/dev/null || true
  if [ -n "$SERVER_IP" ]; then
    if grep -q '^GIKSDNS_PUBLIC_IP=' .env; then
      sed -i "s|^GIKSDNS_PUBLIC_IP=.*|GIKSDNS_PUBLIC_IP=$SERVER_IP|" .env
    else
      printf 'GIKSDNS_PUBLIC_IP=%s\n' "$SERVER_IP" >> .env
    fi
  fi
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

  PANEL_DOMAIN="$(trim "$PANEL_DOMAIN" | tr '[:upper:]' '[:lower:]' | sed 's|^https\?://||; s|/.*$||; s|\.$||')"
  ACME_EMAIL="$(trim "$ACME_EMAIL")"
  ADMIN_USERNAME="$(trim "$ADMIN_USERNAME")"
  valid_domain "$PANEL_DOMAIN" || die "Invalid panel domain: $PANEL_DOMAIN"
  valid_email "$ACME_EMAIL" || die "Invalid ACME email: $ACME_EMAIL"
  valid_username "$ADMIN_USERNAME" || die "Invalid admin username (3-32 chars: letters, digits, _ . -)."
  case "$ADMIN_PASSWORD" in
    *$'\n'*|*$'\r'*) die "Admin password must not contain newlines." ;;
  esac
  [ "${#ADMIN_PASSWORD}" -ge 8 ] || die "Admin password must be at least 8 characters."

  if [ -n "$PANEL_DOMAIN" ] && [ -n "$ACME_EMAIL" ]; then
    CADDYFILE="./Caddyfile.email"
  elif [ -n "$PANEL_DOMAIN" ]; then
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
GIKSDNS_ADMIN_PASSWORD=$(env_quote "$ADMIN_PASSWORD")
GIKSDNS_SECRET=$(gen_secret)
GIKSDNS_PUBLIC_IP=$SERVER_IP
EOF
  chmod 600 .env
  info "Wrote .env (chmod 600)."
fi

# ------------------------------------------------------------ sanity checks -
# Warn (never fail) if the panel domain does not resolve to this server yet:
# Let's Encrypt issuance will fail until DNS points here.
if [ -n "${PANEL_DOMAIN:-}" ]; then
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
port_listeners() { # port_listeners <port> <proto>
  if command -v ss >/dev/null 2>&1; then
    if [ "$2" = udp ]; then ss -lunHp "sport = :$1" 2>/dev/null || ss -lunH "sport = :$1" 2>/dev/null || true
    else ss -ltnHp "sport = :$1" 2>/dev/null || ss -ltnH "sport = :$1" 2>/dev/null || true; fi
  fi
}

# Ubuntu's systemd-resolved stub listener (127.0.0.53:53) blocks Docker from
# binding 0.0.0.0:53 — the most common first-install failure. Fix it
# automatically: disable only the stub listener (resolved keeps working as
# the system resolver via /run/systemd/resolve/resolv.conf).
# Opt out with GIKSDNS_SKIP_RESOLVED_FIX=1.
fix_systemd_resolved_stub() {
  [ "${GIKSDNS_SKIP_RESOLVED_FIX:-0}" = 1 ] && return 0
  local out
  out="$(port_listeners 53 udp)$(port_listeners 53 tcp)"
  printf '%s' "$out" | grep -q '127.0.0.53' || return 0
  step "Freeing port 53 (systemd-resolved stub listener detected)"
  mkdir -p /etc/systemd/resolved.conf.d
  printf '[Resolve]\nDNSStubListener=no\n' > /etc/systemd/resolved.conf.d/giksdns.conf
  ok "Wrote /etc/systemd/resolved.conf.d/giksdns.conf (DNSStubListener=no)"
  # If /etc/resolv.conf points at the stub file, point it at the real one
  # so the server itself keeps resolving names.
  if [ -L /etc/resolv.conf ]; then
    case "$(readlink /etc/resolv.conf)" in
      *stub-resolv.conf)
        ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf
        ok "Pointed /etc/resolv.conf at /run/systemd/resolve/resolv.conf"
        ;;
    esac
  fi
  systemctl restart systemd-resolved >/dev/null 2>&1 || warn "Could not restart systemd-resolved."
  # Give the stub a moment to release the port.
  for _ in 1 2 3 4 5; do
    out="$(port_listeners 53 udp)$(port_listeners 53 tcp)"
    printf '%s' "$out" | grep -q '127.0.0.53' || break
    sleep 1
  done
  if printf '%s' "$out" | grep -q '127.0.0.53'; then
    warn "systemd-resolved stub is still holding port 53; GiksDNS may fail to start."
  else
    ok "Port 53 is free now."
  fi
}

check_port() { # check_port <port> <proto> — fail early with a clear message
  local port="$1" proto="$2" out=""
  out="$(port_listeners "$port" "$proto")"
  if [ -n "$out" ]; then
    printf '%s\n' "$out" >&2
    die "Port $port/$proto is already in use by another service (see above). Stop that service, then re-run the installer."
  fi
}

# Skip port handling if our stack is already running (re-run case).
# Capture first: grep -q + pipefail can SIGPIPE docker compose and
# falsely report our own containers as a foreign service on port 53.
RUNNING_CONTAINERS="$(docker compose ps --status running </dev/null 2>/dev/null || true)"
case "$RUNNING_CONTAINERS" in
  *giksdns-app*) : ;;  # app is up: host ports are ours, skip checks
  *)
  command -v ss >/dev/null 2>&1 || warn "ss not found; cannot check for port conflicts before starting."
  fix_systemd_resolved_stub
  check_port 53 udp
  check_port 53 tcp
  check_port 80 tcp
  check_port 443 tcp
  check_port 853 tcp
  ok "Ports 53, 80, 443 (panel + SmartDNS SNI relay) and 853 (DoT) are free."
  ;;
esac

# Open firewall ports if ufw is active.
UFW_STATUS=""
command -v ufw >/dev/null 2>&1 && UFW_STATUS="$(ufw status </dev/null 2>/dev/null || true)"
if printf '%s' "$UFW_STATUS" | grep -qi '^Status: active'; then
  info "ufw is active — opening 53/udp, 53/tcp, 80/tcp, 443/tcp, 443/udp, 853/tcp ..."
  ufw allow </dev/null 53/udp >/dev/null || true
  ufw allow </dev/null 53/tcp >/dev/null || true
  ufw allow </dev/null 80/tcp >/dev/null || true
  ufw allow </dev/null 443/tcp >/dev/null || true
  ufw allow </dev/null 443/udp >/dev/null || true
  ufw allow </dev/null 853/tcp >/dev/null || true
fi

# ------------------------------------------------------------------ start --
step "Building and starting GiksDNS"
docker compose up -d --build </dev/null || die "docker compose failed. See the error above, fix it, then re-run the installer (your .env is preserved)."

info "Waiting for the panel to become healthy ..."
HEALTHY=0
for _ in $(seq 1 30); do
  if docker compose exec -T app python -c \
      "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/v1/health', timeout=3)" \
      </dev/null >/dev/null 2>&1; then
    HEALTHY=1; break
  fi
  sleep 2
done
[ "$HEALTHY" -eq 1 ] || warn "Panel did not report healthy yet. Check: docker compose logs -f (in $INSTALL_DIR)"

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
[ -f "\$DIR/.env" ] && DOMAIN=\$(sed -n 's/^PANEL_DOMAIN=//p' "\$DIR/.env" | tail -n 1 | tr -cd 'A-Za-z0-9.-')
VER=""
[ -f "\$DIR/VERSION" ] && VER=\$(tr -cd 'A-Za-z0-9.+-' < "\$DIR/VERSION")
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
install_cli_and_motd || warn "Could not install the giksdns command / login banner."

# ----------------------------------------------------------------- report --
SERVER_IP="${SERVER_IP:-$(detect_public_ip || true)}"
if [ -n "${NO_COLOR:-}" ] || [ "${TERM:-}" = "dumb" ] || [ ! -t 1 ]; then
  echo
  echo "GiksDNS is installed ($INSTALL_DIR)"
  if [ -n "${PANEL_DOMAIN:-}" ]; then
    echo "  Panel: https://$PANEL_DOMAIN"
    echo "  DNS-over-HTTPS: https://$PANEL_DOMAIN/dns-query"
    echo "  DNS-over-TLS: $PANEL_DOMAIN (port 853)"
    echo "  Subscriber portal: https://$PANEL_DOMAIN/portal"
  else
    echo "  Panel: http://${SERVER_IP:-<server-ip>} (plain HTTP - add a domain for HTTPS)"
  fi
  echo "  Username: ${ADMIN_USERNAME:-admin}"
  echo "  DNS server for others: ${SERVER_IP:-<server-ip>} (port 53 udp+tcp)"
  [ -n "$GENERATED_PASSWORD" ] && echo "  Password: $GENERATED_PASSWORD  <-- save it now, not shown again"
  echo "  Manage from the terminal: run giksdns (server settings menu)"
else
echo
printf '\033[1;32m╭──────────────────────────────────────────────────────────────╮\033[0m\n'
printf '\033[1;32m│\033[0m  \033[1mGiksDNS is installed\033[0m  (%s)\n' "$INSTALL_DIR"
if [ -n "${PANEL_DOMAIN:-}" ]; then
  printf '\033[1;32m│\033[0m  Panel:    \033[1;36mhttps://%s\033[0m\n' "$PANEL_DOMAIN"
  printf '\033[1;32m│\033[0m  \033[2mCertificate is issued automatically; first load may take ~a minute.\033[0m\n'
else
  printf '\033[1;32m│\033[0m  Panel:    \033[1;36mhttp://%s\033[0m  (plain HTTP — add a domain for HTTPS)\n' "${SERVER_IP:-<server-ip>}"
fi
printf '\033[1;32m│\033[0m  Username: %s\n' "${ADMIN_USERNAME:-admin}"
printf '\033[1;32m│\033[0m  DNS server for others: \033[1;36m%s\033[0m  (port 53 udp+tcp)\n' "${SERVER_IP:-<server-ip>}"
if [ -n "${PANEL_DOMAIN:-}" ]; then
  printf '\033[1;32m│\033[0m  DNS-over-HTTPS: \033[1;36mhttps://%s/dns-query\033[0m\n' "$PANEL_DOMAIN"
  printf '\033[1;32m│\033[0m  DNS-over-TLS:   \033[1;36m%s\033[0m  (port 853)\n' "$PANEL_DOMAIN"
  printf '\033[1;32m│\033[0m  Subscriber portal: \033[1;36mhttps://%s/portal\033[0m\n' "$PANEL_DOMAIN"
fi
if [ -n "$GENERATED_PASSWORD" ]; then
  printf '\033[1;32m│\033[0m  Password: %s   \033[1;33m<-- save it now, not shown again\033[0m\n' "$GENERATED_PASSWORD"
fi
printf '\033[1;32m│\033[0m  Manage from the terminal: run \033[1;36mgiksdns\033[0m (server settings menu)\n'
printf '\033[1;32m╰──────────────────────────────────────────────────────────────╯\033[0m\n'
fi
cat <<'EOF'

Next steps:
  1. Log in and enable two-factor authentication (Settings / Profile).
  2. Add your first zone, then point your domain's NS records at this
     server (create glue/A records for ns1.<your-domain> -> server IP at
     your registrar).
  3. This server is now a PUBLIC DNS server by default: anyone can point
     their DNS at the IP above (also DoH/DoT). Anti-abuse is built in
     (per-IP rate limits, ANY refusal, UDP truncation, blocklist).
     In the panel you can switch to whitelist mode (only subscribers who
     registered their IP in the portal may resolve) and toggle SmartDNS
     categories deciding which traffic routes through this server.
  4. Manage the server any time with the `giksdns` command (menu for
     admin password, domain, access mode, users (incl. bulk), alerts, sessions, backup, update...).
     Update later with:  giksdns update   (or sudo bash update.sh)
EOF
}
main "$@"
