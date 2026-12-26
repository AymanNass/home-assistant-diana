#!/usr/bin/with-contenv bashio
# shellcheck shell=bash
set -e
# Il layout modificato dall'app (se esiste) vive su /data e sopravvive a riavvii
# e aggiornamenti. Se non c'e', l'app parte dalla configurazione di Diana (src/config.ts).
export LAYOUT_FILE="/data/layouts.json"
export CONNECTION_FILE="/data/connection.json"
export SETTINGS_FILE="/data/settings.json"
export SHOPPING_FILE="/data/shopping.json"
export PORT=3000
bashio::log.info "Avvio Dashboard Casa Diana sulla porta ${PORT}..."
cd /app
exec npx vite preview --host 0.0.0.0 --port "${PORT}" --strictPort
