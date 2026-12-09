#!/usr/bin/env bash
# Runs the user service t3code.service from an upstream T3 release through a systemd drop-in.
# `pin-server.sh <version>` installs it, then a background unit switches once no agent turn runs;
# `--now` switches at once. Undo: delete the drop-in and restart (an older T3 needs statev2.before-<version>).
set -euo pipefail

version="${1:?usage: pin-server.sh <version> [--now]}"
mode="${2:-}"
unit=t3code.service
t3home="${T3CODE_HOME:-$HOME/.t3}"
data="$t3home/userdata"
# Outside the T3 home: a server started from runtime/versions/<v> deletes the other versions there,
# including the one the desktop app's SSH launcher runs.
dir="$HOME/.local/share/z3code/t3/$version"
dropin="$HOME/.config/systemd/user/$unit.d/50-z3-pin.conf"
self="$HOME/.local/share/z3code/pin-server.sh"
waiter=z3-pin-server
tmp=""

log() { echo "pin-server: $*" >&2; }
newest() { printf '%s\n%s\n' "$1" "$2" | sort -V | tail -n1; }

install_release() {
  [ "$(cat "$dir/.install-complete" 2>/dev/null)" = "$version" ] && return
  local arch asset digest
  case "$(uname -m)" in
    x86_64) arch=x64 ;;
    aarch64 | arm64) arch=arm64 ;;
    *) log "no T3 release for $(uname -m)"; exit 1 ;;
  esac
  asset="t3-$version-linux-$arch.tar.gz"
  digest="$(curl -fsSL "https://api.github.com/repos/pingdotgg/t3code/releases/tags/v$version" |
    jq -r --arg name "$asset" '.assets[] | select(.name == $name) | .digest // empty')"
  [[ $digest == sha256:* ]] || { log "release v$version has no sha256 digest for $asset"; exit 1; }
  mkdir -p "${dir%/*}"
  tmp="$(mktemp -d "${dir%/*}/.staging-XXXXXX")"
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL -o "$tmp/$asset" "https://github.com/pingdotgg/t3code/releases/download/v$version/$asset"
  echo "${digest#sha256:}  $tmp/$asset" | sha256sum -c --quiet
  mkdir "$tmp/root"
  tar -xzf "$tmp/$asset" -C "$tmp/root" --strip-components=1
  [ "$("$tmp/root/t3" --version)" = "t3 v$version" ] || { log "$asset is not T3 $version"; exit 1; }
  echo "$version" > "$tmp/root/.install-complete"
  rm -rf "$dir"
  mv "$tmp/root" "$dir"
  rm -rf "$tmp"
  log "installed T3 $version in $dir"
}

main_pid() { systemctl --user show -p MainPID --value "$unit"; }

running_version() {
  local pid
  pid="$(main_pid)"
  [ "$pid" != 0 ] && "$(readlink -f "/proc/$pid/exe")" --version 2>/dev/null | sed 's/^t3 v//' || true
}

# The unit's own ExecStart arguments, kept in systemd's quoting; drop-ins never change them.
unit_args() {
  local fragment args
  fragment="$(systemctl --user show -p FragmentPath --value "$unit")"
  [ -f "$fragment" ] || { log "no $unit to pin"; exit 1; }
  args="$(sed -n 's/^ExecStart=//p' "$fragment" | tail -n1 | sed -E 's/^[^ ]+ *//; s/^serve( |$)//')"
  case " $args " in
    *" __service-launcher "*) log "$unit runs T3's own launcher; use 't3 update $version'"; exit 1 ;;
  esac
  echo "$args"
}

check_upgrade() {
  local from="$1"
  if [ -n "$from" ] && [ "$(newest "$from" "$version")" != "$version" ]; then
    log "refusing to go from T3 $from down to $version: its database may hold newer migrations"
    exit 1
  fi
}

busy_agents() {
  systemctl --user list-units --type=scope --state=running --no-legend --plain 't3code-*.scope' |
    awk '{print $1}' | grep -Evc '^t3code-(terminal|preview-browser)-' || true
}

wait_idle() {
  local busy last="" idle=0
  while [ "$idle" -lt 2 ]; do
    [ "$SECONDS" -lt 259200 ] || { log "agents stayed busy for 3 days; giving up"; exit 1; }
    busy="$(busy_agents)"
    [ "$busy" != "$last" ] && log "$busy agent processes running"
    last="$busy"
    if [ "$busy" = 0 ]; then idle=$((idle + 1)); else idle=0; fi
    [ "$idle" -lt 2 ] && sleep 60
  done
}

# The desktop app's SSH launcher starts its own server on this home whenever none answers, unless
# this lock is held, as T3's boot service holds it while it swaps servers. Exiting releases it.
hold_serving_lock() {
  local line=""
  mkdir -p "$t3home/runtime"
  coproc LOCK { exec python3 -I -c '
import sqlite3, sys
db = sqlite3.connect(sys.argv[1], isolation_level=None, timeout=0)
db.execute("BEGIN EXCLUSIVE")
print("held", flush=True)
sys.stdin.read()' "$t3home/runtime/service-serving.lock" 2>/dev/null; }
  read -r line <&"${LOCK[0]}" || true
  [ "$line" = held ] || { log "another T3 launcher holds $t3home/runtime/service-serving.lock"; exit 1; }
}

db_holders() {
  find /proc/[0-9]*/fd -maxdepth 1 -lname "$data/statev2.sqlite*" 2>/dev/null |
    cut -d/ -f3 | sort -u | paste -sd' ' || true
}

# Taken while the unit is stopped, so restoring it loses nothing. Replaces any older copy.
backup_db() {
  local copy="$data/statev2.before-$version" staging="$data/.statev2.copying" need free
  [ -f "$data/statev2.sqlite" ] || return 0
  need=$(($(du -cb "$data"/statev2.sqlite* | tail -n1 | cut -f1) + 1073741824))
  free="$(df --output=avail -B1 "$data" | tail -n1)"
  [ "$free" -ge "$need" ] || { log "need $need bytes free in $data for the database copy, have $free"; return 1; }
  rm -rf "$staging"
  mkdir "$staging" && cp -p "$data"/statev2.sqlite* "$staging"/ || { rm -rf "$staging"; return 1; }
  find "$data" -maxdepth 1 -name 'statev2.before-*' -exec rm -rf {} +
  mv "$staging" "$copy"
  log "copied the database to $copy"
}

# A server keeps writing to a database file moved under it, so only move files nothing holds.
restore_db() {
  local holders failed
  [ -d "$data/statev2.before-$version" ] || return 0
  holders="$(db_holders)"
  [ -z "$holders" ] || { log "not restoring the database: processes $holders hold it open"; return 1; }
  failed="$data/statev2.failed-$version-$(date -u +%Y%m%dT%H%M%SZ)"
  mkdir "$failed"
  mv "$data"/statev2.sqlite* "$failed"/
  cp -p "$data/statev2.before-$version"/statev2.sqlite* "$data"/
  log "restored the database from statev2.before-$version; T3 $version's copy is in $failed"
}

# Ready once the unit's own server publishes its runtime record and answers; migrations run first.
serving() {
  local want="$1" pid origin deadline=$((SECONDS + 900))
  while [ "$SECONDS" -lt "$deadline" ] && ! systemctl --user is-failed --quiet "$unit"; do
    pid="$(main_pid)"
    origin="$(jq -r --argjson pid "$pid" --arg v "$want" \
      'select(.pid == $pid and .serverVersion == $v) | .origin' "$data/server-runtime.json" 2>/dev/null || true)"
    [ -n "$origin" ] && curl -s -o /dev/null --max-time 5 "$origin/" && return 0
    sleep 2
  done
  log "T3 $want is not serving: $(systemctl --user show -p ActiveState -p Result -p NRestarts "$unit" | paste -sd' ')"
  return 1
}

switch() {
  local from args holders old="" copied=""
  systemctl --user is-active --quiet "$unit" || { log "$unit is not running; start it first"; exit 1; }
  if [ "$(jq -r .pid "$data/server-runtime.json" 2>/dev/null)" != "$(main_pid)" ]; then
    log "a server outside $unit owns $t3home: $(cat "$data/server-runtime.json" 2>/dev/null)"
    exit 1
  fi
  from="$(running_version)"
  check_upgrade "$from"
  install_release
  args="$(unit_args)"
  [ -f "$dropin" ] && old="$(cat "$dropin")"
  hold_serving_lock
  log "stopping $unit (T3 ${from:-unknown})"
  systemctl --user stop "$unit"
  if [ "$from" != "$version" ]; then
    holders="$(db_holders)"
    if [ -n "$holders" ] || ! backup_db; then
      log "no database copy${holders:+ (processes $holders hold it open)}, so $unit stays on T3 $from"
      systemctl --user start "$unit"
      serving "$from" || true
      exit 1
    fi
    copied=1
  fi
  mkdir -p "${dropin%/*}"
  printf '[Service]\nEnvironmentFile=-%s\nExecStart=\nExecStart=%s\n' \
    "$t3home/service.env" "$dir/t3 serve${args:+ $args}" > "$dropin"
  systemctl --user daemon-reload
  systemctl --user reset-failed "$unit" 2>/dev/null || true
  systemctl --user start "$unit"
  if serving "$version"; then
    # The nix launcher's record of the newest T3 that opened the database; it warns on a downgrade.
    echo "$version" > "$data/nix-t3-version"
    log "$unit runs T3 $version (was ${from:-unknown})"
    return
  fi
  log "going back to T3 ${from:-as before}"
  systemctl --user stop "$unit"
  if [ -n "$old" ]; then printf '%s\n' "$old" > "$dropin"; else rm -f "$dropin"; fi
  systemctl --user daemon-reload
  [ -z "$copied" ] || restore_db || true
  systemctl --user reset-failed "$unit" 2>/dev/null || true
  systemctl --user start "$unit"
  if serving "$from"; then log "$unit is back on T3 $from"; fi
  exit 1
}

case "$mode" in
  --now) switch ;;
  --wait)
    wait_idle
    switch
    ;;
  "")
    if systemctl --user is-active --quiet "$waiter"; then
      log "a pin is already waiting; stop it first: systemctl --user stop $waiter"
      exit 1
    fi
    check_upgrade "$(running_version)"
    unit_args > /dev/null
    install_release
    [ "$0" -ef "$self" ] || install -Dm755 "$0" "$self"
    systemd-run --user --collect --quiet --unit="$waiter" --description="Pin T3 server to $version" \
      --setenv=PATH="$PATH" --setenv=T3CODE_HOME="$t3home" "$self" "$version" --wait
    log "switches $unit to T3 $version once no agent turn runs; follow: journalctl --user -u $waiter -f"
    ;;
  *) log "unknown option $mode"; exit 2 ;;
esac
