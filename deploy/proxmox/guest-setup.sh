#!/bin/bash
# Runs inside VM 101. Cleans the old web root and serves the prototype with nginx.
set -euo pipefail

SRC="${1:-/tmp/elmerka-src}"

if [[ ! -f /etc/os-release ]]; then
  echo "VM 101 is not a Linux guest. The disk was not replaced." >&2
  exit 2
fi

# shellcheck disable=SC1091
. /etc/os-release

case "${ID:-}" in
  debian|ubuntu)
    ;;
  *)
    echo "VM 101 is ${PRETTY_NAME:-Linux}, which this deploy does not configure. The disk was not replaced." >&2
    exit 3
    ;;
esac

if [[ ! -f "$SRC/deploy/nginx/elmerka.conf" || ! -f "$SRC/prototype/index.html" ]]; then
  echo "The prototype bundle at $SRC is incomplete." >&2
  exit 4
fi

export DEBIAN_FRONTEND=noninteractive

for unit in apache2 caddy httpd lighttpd nginx; do
  systemctl stop "$unit" 2>/dev/null || true
done
for unit in apache2 caddy httpd lighttpd; do
  systemctl disable "$unit" 2>/dev/null || true
done

if dpkg -s apache2 >/dev/null 2>&1; then
  apt-get remove -y apache2
fi

apt-get update
apt-get install -y nginx

rm -rf /var/www/elmerka /var/www/html
mkdir -p /var/www/elmerka
cp -a "$SRC/prototype/." /var/www/elmerka/
chown -R www-data:www-data /var/www/elmerka

install -m 644 "$SRC/deploy/nginx/elmerka.conf" /etc/nginx/sites-available/elmerka
ln -sfn /etc/nginx/sites-available/elmerka /etc/nginx/sites-enabled/elmerka
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl enable nginx
systemctl restart nginx

echo "nginx is serving /var/www/elmerka"
