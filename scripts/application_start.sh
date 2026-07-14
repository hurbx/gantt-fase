#!/bin/bash
set -e

APP_DIR="/home/ec2-user/gantt"
export PATH="/home/ec2-user/.nvm/versions/node/v22.0.0/bin:$PATH"

echo "=== Iniciando aplicacion con PM2 ==="
cd "$APP_DIR/backend"

pm2 start server.js \
  --name gantt-fase \
  --interpreter node \
  --node-args="--env-file=../.env" \
  --env production \
  --log "$APP_DIR/logs/app.log" \
  --error "$APP_DIR/logs/error.log"

pm2 save

echo "=== Aplicacion iniciada correctamente ==="
pm2 status
