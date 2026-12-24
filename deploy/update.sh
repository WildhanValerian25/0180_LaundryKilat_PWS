#!/usr/bin/env bash
# Memperbarui API di VPS setelah ada push baru: bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
npm ci --silent
npm run -s db:migrate
pm2 startOrReload ecosystem.config.js --update-env
sleep 3
curl -fsS http://127.0.0.1/api/health && echo
