#!/usr/bin/env bash
# Deploy the ElMerka prototype onto Proxmox VM 101.
# Run from this PC. SSH to the Proxmox host uses your key or prompts for the root password.
set -euo pipefail

PVE_HOST="${PVE_HOST:-root@192.168.1.100}"
VMID="${VMID:-101}"
SERVE_PORT="${SERVE_PORT:-8766}"
GUEST_USER="${GUEST_USER:-root}"

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STAGE="$(mktemp -d)"
REMOTE_TAR="/tmp/elmerka-src.tar"
REMOTE_DIR="/tmp/elmerka-src"

cleanup() {
  rm -rf "$STAGE"
}
trap cleanup EXIT

SSH_OPTS=(-o StrictHostKeyChecking=accept-new -o ConnectTimeout=15)

echo "Packing prototype from $ROOT"
mkdir -p "$STAGE/elmerka-src/deploy/nginx" "$STAGE/elmerka-src/deploy/proxmox"
cp -a "$ROOT/prototype" "$STAGE/elmerka-src/prototype"
cp -a "$ROOT/deploy/nginx/elmerka.conf" "$STAGE/elmerka-src/deploy/nginx/elmerka.conf"
cp -a "$ROOT/deploy/proxmox/guest-setup.sh" "$STAGE/elmerka-src/deploy/proxmox/guest-setup.sh"
tar -C "$STAGE" -cf "$STAGE/elmerka-src.tar" elmerka-src

echo "Reading VM $VMID on $PVE_HOST"
ssh "${SSH_OPTS[@]}" "$PVE_HOST" "qm config $VMID"
STATUS="$(ssh "${SSH_OPTS[@]}" "$PVE_HOST" "qm status $VMID")"
echo "$STATUS"
if [[ "$STATUS" != *"running"* ]]; then
  echo "Starting VM $VMID"
  ssh "${SSH_OPTS[@]}" "$PVE_HOST" "qm start $VMID"
  sleep 5
fi

install_over_ssh() {
  local guest_ip="$1"
  echo "Copying the prototype to ${GUEST_USER}@${guest_ip}"
  scp "${SSH_OPTS[@]}" "$STAGE/elmerka-src.tar" "${GUEST_USER}@${guest_ip}:$REMOTE_TAR"
  ssh "${SSH_OPTS[@]}" "${GUEST_USER}@${guest_ip}" "rm -rf '$REMOTE_DIR' && tar -C /tmp -xf '$REMOTE_TAR' && bash '$REMOTE_DIR/deploy/proxmox/guest-setup.sh' '$REMOTE_DIR'"
  echo "Open http://${guest_ip}/"
}

echo "Waiting for the guest agent"
if ssh "${SSH_OPTS[@]}" "$PVE_HOST" "for i in \$(seq 1 8); do qm guest cmd $VMID ping >/dev/null 2>&1 && exit 0; sleep 2; done; exit 1"; then
  echo "Copying the prototype to the Proxmox host"
  scp "${SSH_OPTS[@]}" "$STAGE/elmerka-src.tar" "$PVE_HOST:$REMOTE_TAR"
  echo "Serving the bundle to the guest and installing nginx"
  ssh "${SSH_OPTS[@]}" "$PVE_HOST" "bash -s" -- "$VMID" "$SERVE_PORT" "$REMOTE_TAR" "$REMOTE_DIR" <<'REMOTE'
set -euo pipefail
VMID="$1"
SERVE_PORT="$2"
REMOTE_TAR="$3"
REMOTE_DIR="$4"

rm -rf "$REMOTE_DIR"
mkdir -p "$REMOTE_DIR"
tar -C /tmp -xf "$REMOTE_TAR"

mapfile -t HOST_ADDRS < <(ip -4 -o addr show scope global | awk '{print $4}' | cut -d/ -f1)
if [[ ${#HOST_ADDRS[@]} -eq 0 ]]; then
  echo "The Proxmox host has no IPv4 address the guest can reach." >&2
  exit 1
fi

python3 -m http.server "$SERVE_PORT" --bind 0.0.0.0 --directory /tmp >/tmp/elmerka-http.log 2>&1 &
HTTP_PID=$!
cleanup_http() { kill "$HTTP_PID" 2>/dev/null || true; }
trap cleanup_http EXIT
sleep 0.5

guest_exec() {
  local out code
  if ! out="$(qm guest exec "$VMID" --timeout 900 -- "$@")"; then
    printf '%s\n' "$out" >&2
    return 1
  fi
  printf '%s\n' "$out" >&2
  code="$(printf '%s' "$out" | python3 -c 'import json,sys
raw=sys.stdin.read()
try:
    data=json.loads(raw)
except Exception:
    print(1)
else:
    print(int(data.get("exitcode", 1)))')"
  return "$code"
}

echo "Making sure the guest can download the bundle"
guest_exec bash -lc "command -v curl >/dev/null || (export DEBIAN_FRONTEND=noninteractive; apt-get update && apt-get install -y curl)"

PULLED=""
for ADDR in "${HOST_ADDRS[@]}"; do
  if guest_exec bash -lc "curl -fsSL --retry 3 --retry-delay 1 http://$ADDR:$SERVE_PORT/elmerka-src.tar -o /tmp/elmerka-src.tar"; then
    PULLED="$ADDR"
    break
  fi
done

if [[ -z "$PULLED" ]]; then
  echo "VM $VMID could not download the prototype from the Proxmox host." >&2
  exit 1
fi

guest_exec bash -lc "rm -rf /tmp/elmerka-src && tar -C /tmp -xf /tmp/elmerka-src.tar && bash /tmp/elmerka-src/deploy/proxmox/guest-setup.sh /tmp/elmerka-src"

python3 - "$VMID" <<'PY'
import json, subprocess, sys
vmid = sys.argv[1]
raw = subprocess.check_output(["qm", "guest", "cmd", vmid, "network-get-interfaces"], text=True)
data = json.loads(raw)
rows = data.get("result", data if isinstance(data, list) else [])
ips = []
for row in rows:
    for addr in row.get("ip-addresses", []):
        ip = addr.get("ip-address", "")
        if addr.get("ip-address-type") == "ipv4" and not ip.startswith("127."):
            ips.append(ip)
if not ips:
    sys.exit("Nginx is installed, but no guest IPv4 address was found.")
print("Open http://%s/" % ips[0])
PY
REMOTE
  exit 0
fi

echo "Guest agent is not installed. Finding the guest address and using SSH."
GUEST_IP="$(ssh "${SSH_OPTS[@]}" "$PVE_HOST" "bash -s" -- "$VMID" <<'REMOTE'
set -euo pipefail
VMID="$1"
MAC="$(qm config "$VMID" | sed -n 's/.*virtio=\([^,]*\).*/\1/p' | tr '[:upper:]' '[:lower:]')"
if [[ -z "$MAC" ]]; then
  echo "VM $VMID has no virtio MAC address." >&2
  exit 1
fi
CIDR="$(ip -4 -o addr show dev vmbr0 scope global | awk '{print $4; exit}')"
if [[ -z "$CIDR" ]]; then
  echo "vmbr0 has no IPv4 address." >&2
  exit 1
fi
python3 - "$CIDR" <<'PY'
import ipaddress, subprocess, sys
net = ipaddress.ip_interface(sys.argv[1]).network
procs = []
for host in net.hosts():
    procs.append(subprocess.Popen(
        ["ping", "-c", "1", "-W", "1", str(host)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    ))
    if len(procs) >= 64:
        for proc in procs:
            proc.wait()
        procs = []
for proc in procs:
    proc.wait()
PY
IP="$(ip neigh show | awk -v mac="$MAC" 'tolower($0) ~ mac && $1 ~ /^[0-9]+\./ {print $1; exit}')"
if [[ -z "$IP" ]]; then
  echo "VM $VMID did not answer ARP on $CIDR." >&2
  exit 1
fi
printf '%s\n' "$IP"
REMOTE
)"

install_over_ssh "$GUEST_IP"
