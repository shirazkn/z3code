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
dir="$t3home/runtime/versions/$version"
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
  mkdir -p "$t3home/runtime/versions"
  tmp="$(mktemp -d "$t3home/runtime/.z3-pin-XXXXXX")"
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

running_version() {
  local pid
  pid="$(systemctl --user show -p MainPID --value "$unit")"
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

# Before a newer T3 migrates the database in place, keep one copy that the older version can open.
backup_db() {
  local copy="$data/statev2.before-$version" staging="$data/.statev2.copying" need free
  [ -f "$data/statev2.sqlite" ] && [ ! -d "$copy" ] || return 0
  need=$(($(du -cb "$data"/statev2.sqlite* | tail -n1 | cut -f1) + 1073741824))
  free="$(df --output=avail -B1 "$data" | tail -n1)"
  [ "$free" -ge "$need" ] || { log "need $need bytes free in $data for the database copy, have $free"; return 1; }
  rm -rf "$staging"
  mkdir "$staging" && cp -p "$data"/statev2.sqlite* "$staging"/ || { rm -rf "$staging"; return 1; }
  find "$data" -maxdepth 1 -name 'statev2.before-*' -exec rm -rf {} +
  mv "$staging" "$copy"
  log "copied the database to $copy"
}

restarts() { systemctl --user show -p NRestarts --value "$unit"; }

switch() {
  local from args before old=""
  from="$(running_version)"
  check_upgrade "$from"
  install_release
  args="$(unit_args)"
  [ -f "$dropin" ] && old="$(cat "$dropin")"
  systemctl --user stop "$unit"
  if [ "$from" != "$version" ] && ! backup_db; then
    systemctl --user start "$unit"
    log "no database copy, so $unit stays on T3 ${from:-as before}"
    exit 1
  fi
  mkdir -p "${dropin%/*}"
  printf '[Service]\nEnvironmentFile=-%s\nExecStart=\nExecStart=%s\n' \
    "$t3home/service.env" "$dir/t3 serve${args:+ $args}" > "$dropin"
  systemctl --user daemon-reload
  systemctl --user start "$unit"
  before="$(restarts)"
  sleep 45
  if [ "$(systemctl --user is-active "$unit")" = active ] && [ "$(restarts)" = "$before" ]; then
    log "$unit runs T3 $version (was ${from:-unknown})"
    return
  fi
  log "T3 $version did not stay up; restoring T3 ${from:-as before} and its database"
  systemctl --user stop "$unit"
  if [ -n "$old" ]; then printf '%s\n' "$old" > "$dropin"; else rm -f "$dropin"; fi
  systemctl --user daemon-reload
  if [ -d "$data/statev2.before-$version" ] && [ "$from" != "$version" ]; then
    rm -rf "$data/statev2.failed-$version"
    mkdir "$data/statev2.failed-$version"
    mv "$data"/statev2.sqlite* "$data/statev2.failed-$version"/
    cp -p "$data/statev2.before-$version"/statev2.sqlite* "$data"/
  fi
  systemctl --user reset-failed "$unit" || true
  systemctl --user start "$unit"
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
