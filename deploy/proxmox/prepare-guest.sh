#!/bin/bash
# One-time access fix for VM 101. The OS stays. SSH and DHCP are enabled
# so the prototype can be copied in. Nothing else on the disk is removed.
set -euo pipefail

VMID=101
PUBKEY='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMYbK7+EEajYVXFdbQ40pistxRaWzVTAs9e8lGhPcu3A fsaz87@@hotmail.com'
MNT=/mnt/elmerka-vm101

echo "Stopping VM $VMID"
qm shutdown "$VMID" --timeout 30 || true
for _ in $(seq 1 20); do
  qm status "$VMID" | grep -q stopped && break
  sleep 2
done
if qm status "$VMID" | grep -q running; then
  qm stop "$VMID"
fi

DISK="$(pvesm path local-lvm:vm-101-disk-0)"
echo "Disk: $DISK"

modprobe nbd max_part=8
qemu-nbd --disconnect /dev/nbd0 >/dev/null 2>&1 || true
qemu-nbd --connect=/dev/nbd0 "$DISK"
sleep 1
partprobe /dev/nbd0 || true
sleep 1

lsblk -o NAME,FSTYPE,SIZE,LABEL,PARTLABEL /dev/nbd0

ROOT_DEV=""
if [[ -e /dev/nbd0p2 ]]; then
  FSTYPE="$(blkid -o value -s TYPE /dev/nbd0p2 || true)"
  if [[ "$FSTYPE" == "ext4" || "$FSTYPE" == "xfs" || "$FSTYPE" == "btrfs" ]]; then
    ROOT_DEV=/dev/nbd0p2
  fi
fi
if [[ -z "$ROOT_DEV" ]]; then
  for part in /dev/nbd0p*; do
    FSTYPE="$(blkid -o value -s TYPE "$part" || true)"
    if [[ "$FSTYPE" == "ext4" || "$FSTYPE" == "xfs" ]]; then
      ROOT_DEV="$part"
    fi
  done
fi

if [[ -z "$ROOT_DEV" ]]; then
  echo "No Linux root filesystem was found. The disk was not changed." >&2
  qemu-nbd --disconnect /dev/nbd0 || true
  qm start "$VMID"
  exit 2
fi

echo "Mounting $ROOT_DEV"
mkdir -p "$MNT"
mount "$ROOT_DEV" "$MNT"

if [[ ! -f "$MNT/etc/os-release" ]]; then
  echo "Mounted filesystem has no /etc/os-release. Unmounting without changes." >&2
  umount "$MNT"
  qemu-nbd --disconnect /dev/nbd0 || true
  qm start "$VMID"
  exit 2
fi

echo "---- os-release ----"
cat "$MNT/etc/os-release"
echo "---- users ----"
grep -E '/bin/bash|/bin/sh' "$MNT/etc/passwd" || true
echo "---- netplan ----"
ls -l "$MNT/etc/netplan" || true
cat "$MNT/etc/netplan/"*.yaml 2>/dev/null || true

install -d -m 700 "$MNT/root/.ssh"
touch "$MNT/root/.ssh/authorized_keys"
chmod 600 "$MNT/root/.ssh/authorized_keys"
grep -qxF "$PUBKEY" "$MNT/root/.ssh/authorized_keys" || printf '%s\n' "$PUBKEY" >> "$MNT/root/.ssh/authorized_keys"

if [[ -f "$MNT/etc/ssh/sshd_config" ]]; then
  sed -i 's/^[#[:space:]]*PermitRootLogin.*/PermitRootLogin prohibit-password/' "$MNT/etc/ssh/sshd_config"
  grep -q '^PermitRootLogin' "$MNT/etc/ssh/sshd_config" || printf '\nPermitRootLogin prohibit-password\n' >> "$MNT/etc/ssh/sshd_config"
  sed -i 's/^[#[:space:]]*PasswordAuthentication.*/PasswordAuthentication yes/' "$MNT/etc/ssh/sshd_config"
fi

# Match the virtio NIC from qm config, whatever name udev gave it.
cat > "$MNT/etc/netplan/99-elmerka-dhcp.yaml" <<'YAML'
network:
  version: 2
  ethernets:
    lan0:
      match:
        macaddress: "bc:24:11:f2:ed:a8"
      dhcp4: true
      optional: true
YAML
chmod 600 "$MNT/etc/netplan/99-elmerka-dhcp.yaml"

# Make sure ssh starts. systemd symlink is enough when the unit exists.
if [[ -d "$MNT/etc/systemd/system" && -f "$MNT/usr/lib/systemd/system/ssh.service" ]]; then
  mkdir -p "$MNT/etc/systemd/system/multi-user.target.wants"
  ln -sfn /usr/lib/systemd/system/ssh.service "$MNT/etc/systemd/system/multi-user.target.wants/ssh.service"
fi

sync
umount "$MNT"
qemu-nbd --disconnect /dev/nbd0
qm start "$VMID"
echo "VM $VMID started with root SSH key and DHCP"
