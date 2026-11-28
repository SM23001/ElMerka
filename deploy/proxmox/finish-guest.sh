#!/bin/bash
set -euo pipefail

VMID=101
PUBKEY='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMYbK7+EEajYVXFdbQ40pistxRaWzVTAs9e8lGhPcu3A fsaz87@@hotmail.com'
MNT=/mnt/elmerka-vm101
ROOT_DEV=/dev/ubuntu-vg/ubuntu-lv

if [[ ! -e "$ROOT_DEV" ]]; then
  echo "LVM root $ROOT_DEV is not active." >&2
  exit 1
fi

mkdir -p "$MNT"
mountpoint -q "$MNT" || mount "$ROOT_DEV" "$MNT"

if [[ ! -f "$MNT/etc/os-release" ]]; then
  echo "Mounted filesystem has no /etc/os-release. Unmounting without changes." >&2
  umount "$MNT" || true
  exit 2
fi

echo "---- os-release ----"
cat "$MNT/etc/os-release"
echo "---- login shells ----"
awk -F: '$7 ~ /(bash|sh)$/ {print}' "$MNT/etc/passwd"
echo "---- netplan ----"
ls -l "$MNT/etc/netplan" || true
cat "$MNT/etc/netplan/"*.yaml 2>/dev/null || true
echo "---- ssh unit ----"
ls -l "$MNT/usr/lib/systemd/system/ssh.service" "$MNT/lib/systemd/system/ssh.service" 2>/dev/null || true

install -d -m 700 "$MNT/root/.ssh"
touch "$MNT/root/.ssh/authorized_keys"
chmod 600 "$MNT/root/.ssh/authorized_keys"
grep -qxF "$PUBKEY" "$MNT/root/.ssh/authorized_keys" || printf '%s\n' "$PUBKEY" >> "$MNT/root/.ssh/authorized_keys"

if [[ -f "$MNT/etc/ssh/sshd_config" ]]; then
  sed -i 's/^[#[:space:]]*PermitRootLogin.*/PermitRootLogin prohibit-password/' "$MNT/etc/ssh/sshd_config"
  grep -q '^PermitRootLogin' "$MNT/etc/ssh/sshd_config" || printf '\nPermitRootLogin prohibit-password\n' >> "$MNT/etc/ssh/sshd_config"
fi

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

if [[ -f "$MNT/usr/lib/systemd/system/ssh.service" ]]; then
  mkdir -p "$MNT/etc/systemd/system/multi-user.target.wants"
  ln -sfn /usr/lib/systemd/system/ssh.service "$MNT/etc/systemd/system/multi-user.target.wants/ssh.service"
elif [[ -f "$MNT/lib/systemd/system/ssh.service" ]]; then
  mkdir -p "$MNT/etc/systemd/system/multi-user.target.wants"
  ln -sfn /lib/systemd/system/ssh.service "$MNT/etc/systemd/system/multi-user.target.wants/ssh.service"
fi

sync
umount "$MNT"
# Deactivate the guest VG and the loop device so QEMU can open the disk.
vgchange -an ubuntu-vg || true
losetup -d /dev/loop0 2>/dev/null || true
qemu-nbd --disconnect /dev/nbd0 2>/dev/null || true
sleep 1
qm start "$VMID"
echo "VM $VMID started"
