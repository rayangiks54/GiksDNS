#!/usr/bin/env bash
# GiksDNS uninstaller.
#
#   sudo bash uninstall.sh            # stop containers, KEEP data volume
#   sudo bash uninstall.sh --yes      # same, without the confirmation prompt
#   sudo bash uninstall.sh --purge    # also delete data volumes + install dir
#                                     # (asks for an extra confirmation)
set -euo pipefail

INSTALL_DIR="${GIKSDNS_INSTALL_DIR:-/opt/giksdns}"
case "$INSTALL_DIR" in /*) ;; *) INSTALL_DIR="$(pwd)/$INSTALL_DIR" ;; esac
if [ -f "./docker-compose.yml" ] && [ -d "./app" ]; then
  INSTALL_DIR="$(pwd)"
fi
# Read answers from stdin: a terminal when interactive, a pipe when
# scripted (echo y | uninstall.sh). Forcing /dev/tty here would ignore
# piped answers and hang/abort in automation.
TTY_IN=/dev/stdin

YES=0; PURGE=0
for arg in "$@"; do
  case "$arg" in
    --yes|-y) YES=1 ;;
    --purge) PURGE=1 ;;
    -h|--help) sed -n '2,8p' "$0" 2>/dev/null || true; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

confirm() { # confirm <text> — returns 0 on yes (EOF is not a yes)
  [ "$YES" -eq 1 ] && return 0
  local answer=""
  printf '%s [y/N]: ' "$1"
  IFS= read -r answer < "$TTY_IN" || return 1
  case "$answer" in y|Y|yes|YES) return 0 ;; *) return 1 ;; esac
}


# The terminal menu and login banner go away with the uninstall,
# whether data is kept or purged.
remove_cli_and_motd() {
  rm -f /usr/local/bin/giksdns /etc/update-motd.d/99-giksdns 2>/dev/null || true
  echo "Removed the `giksdns` command and login banner."
}

[ -f "$INSTALL_DIR/docker-compose.yml" ] || {
  echo "ERROR: no GiksDNS install found in $INSTALL_DIR" >&2; exit 1; }
# Refuse to treat a random directory as an install (purge deletes it).
if ! grep -q 'giksdns-app' "$INSTALL_DIR/docker-compose.yml" \
   || [ ! -f "$INSTALL_DIR/cli/giksdns" ]; then
  echo "ERROR: $INSTALL_DIR does not look like a GiksDNS install; refusing." >&2
  exit 1
fi
case "$INSTALL_DIR" in
  /|/opt|/usr|/usr/local|/etc|/var|/home|"$HOME")
    echo "ERROR: refusing to uninstall from $INSTALL_DIR." >&2; exit 1 ;;
esac
cd "$INSTALL_DIR"

if [ "$PURGE" -eq 1 ]; then
  echo "This will stop GiksDNS and PERMANENTLY delete:"
  echo "  - the database volume (all zones, users, settings)"
  echo "  - Caddy certificate volumes"
  echo "  - the install directory: $INSTALL_DIR"
  confirm "Are you absolutely sure?" || { echo "Aborted."; exit 0; }
  # Extra confirmation for purge, even with --yes.
  printf 'Type DELETE to confirm purge: '
  IFS= read -r typed < "$TTY_IN" || typed=""
  [ "$typed" = "DELETE" ] || { echo "Aborted (confirmation did not match)."; exit 0; }
  docker compose down -v --remove-orphans </dev/null || {
    echo "ERROR: docker compose down failed; nothing was deleted." >&2; exit 1; }
  remove_cli_and_motd
  cd /
  rm -rf "$INSTALL_DIR"
  echo "GiksDNS purged."
else
  confirm "Stop and remove GiksDNS containers? (Data volume is kept)" \
    || { echo "Aborted."; exit 0; }
  docker compose down --remove-orphans </dev/null || {
    echo "ERROR: docker compose down failed." >&2; exit 1; }
  remove_cli_and_motd
  echo "Containers removed. Data volume 'giksdns-data' and $INSTALL_DIR are kept."
  echo "Reinstall/revive with: cd $INSTALL_DIR && sudo bash install.sh"
  echo "Delete everything with: sudo bash uninstall.sh --purge"
fi
