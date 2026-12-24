#!/usr/bin/env bash
# Memasang API Laundry Kilat di Ubuntu. Jalankan dari folder project sebagai user biasa:
#   bash deploy/setup-vps.sh
# Aman dijalankan ulang: .env dan data yang sudah ada tidak ditimpa.
set -euo pipefail
cd "$(dirname "$0")/.."

langkah() { echo; echo "==> $1"; }
acak() { openssl rand -hex "$1"; }
isi_env() { grep -E "^$1=" .env | cut -d= -f2-; }

if [ "$(id -u)" -eq 0 ]; then
  echo "Jalankan sebagai user biasa yang punya sudo, bukan root." >&2
  exit 1
fi

langkah "1/6 Memasang Nginx, PostgreSQL, dan Node.js"
sudo apt-get update -qq
sudo apt-get install -y -qq curl openssl nginx postgresql
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y -qq nodejs
fi
command -v pm2 >/dev/null || sudo npm install -g --silent pm2
sudo service postgresql start

langkah "2/6 Menyiapkan .env"
if [ ! -f .env ]; then
  while true; do
    read -rsp "Password untuk akun admin, kurir, dan pelanggan awal (minimal 8 karakter): " SEED
    echo
    [ "${#SEED}" -ge 8 ] && break
    echo "Terlalu pendek, coba lagi."
  done
  umask 077
  cat > .env <<ENV
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=laundry_kilat
DB_PASSWORD=$(acak 16)
DB_NAME=laundry_kilat_pws
JWT_ACCESS_SECRET=$(acak 32)
JWT_REFRESH_SECRET=$(acak 32)
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
SEED_PASSWORD='$SEED'
TRUST_PROXY=1
GATEWAY_KEY=$(acak 32)
ENV
  echo ".env dibuat dengan secret acak."
else
  echo ".env sudah ada, tidak diubah."
fi

langkah "3/6 Menyiapkan database"
DB_USER=$(isi_env DB_USER)
DB_NAME=$(isi_env DB_NAME)
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
  # Perintah dikirim lewat stdin supaya password tidak terlihat di daftar proses
  echo "CREATE ROLE $DB_USER LOGIN PASSWORD '$(isi_env DB_PASSWORD)'" | sudo -u postgres psql -q
fi
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1; then
  sudo -u postgres createdb -O "$DB_USER" "$DB_NAME"
fi

langkah "4/6 Memasang dependency, tabel, dan data awal"
npm ci --silent
npm run -s db:migrate
JUMLAH=$(sudo -u postgres psql -d "$DB_NAME" -tAc "SELECT COUNT(*) FROM users")
if [ "$JUMLAH" = "0" ]; then npm run -s db:seed; else echo "Data sudah ada, seeder dilewati."; fi

langkah "5/6 Menjalankan API dengan PM2"
pm2 startOrReload ecosystem.config.js --update-env
pm2 save
if [ -d /run/systemd/system ]; then
  sudo env PATH="$PATH" "$(command -v pm2)" startup systemd -u "$USER" --hp "$HOME" >/dev/null
fi

langkah "6/6 Memasang Nginx"
sudo cp deploy/nginx/laundry-kilat.conf /etc/nginx/sites-available/laundry-kilat
sudo ln -sf /etc/nginx/sites-available/laundry-kilat /etc/nginx/sites-enabled/laundry-kilat
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo service nginx restart

sleep 3
echo
curl -fsS http://127.0.0.1/api/health && echo
echo
echo "Selesai. Langkah berikutnya: pasang Tailscale (lihat deploy/README.md)."
