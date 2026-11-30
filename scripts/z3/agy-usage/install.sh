#!/usr/bin/env bash
# Serves `agy -p /usage` as a T3 HTTP quota source on 127.0.0.1:3791, through socket-activated user units.
# Run it on the T3 server's machine (Linux, systemd), after a sign-in there with `agy`.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="$HOME/.local/share/z3code/agy-usage.py"
units="$HOME/.config/systemd/user"

install -Dm755 "$here/agy-usage.py" "$bin"
mkdir -p "$units"
cat > "$units/agy-usage.socket" <<EOF
[Unit]
Description=Antigravity limits for T3 Code

[Socket]
ListenStream=127.0.0.1:3791
Accept=yes
MaxConnections=4

[Install]
WantedBy=sockets.target
EOF
cat > "$units/agy-usage@.service" <<EOF
[Unit]
Description=Antigravity limits for T3 Code
CollectMode=inactive-or-failed

[Service]
Environment=PATH=%h/.local/bin:%h/.nix-profile/bin:/run/current-system/sw/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=$(command -v python3) -I $bin
StandardInput=socket
StandardOutput=socket
StandardError=journal
CacheDirectory=agy-usage
WorkingDirectory=%C/agy-usage
MemoryMax=512M
RuntimeMaxSec=30
EOF
systemctl --user daemon-reload
systemctl --user enable --now agy-usage.socket
curl -sSf http://127.0.0.1:3791/
echo
echo "In T3: Settings > Providers > Usage providers > Add HTTP source: http://127.0.0.1:3791/"
