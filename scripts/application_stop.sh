#!/bin/bash
set -e

APP_DIR="/home/ec2-user/gantt"
export PATH="/home/ec2-user/.nvm/versions/node/v22.0.0/bin:$PATH"

echo "=== Deteniendo aplicacion existente ==="
if command -v pm2 &> /dev/null; then
  pm2 delete gantt-fase 2>/dev/null || true
  pm2 save --force
fi

echo "=== Aplicacion detenida ==="
