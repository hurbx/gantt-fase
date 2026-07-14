#!/bin/bash
set -e

APP_DIR="/home/ec2-user/gantt"

echo "=== Instalando dependencias del backend ==="
cd "$APP_DIR/backend"
npm ci --production

echo "=== Configurando permisos ==="
chown -R ec2-user:ec2-user "$APP_DIR"
chmod +x "$APP_DIR/scripts/"*.sh

echo "=== Dependencias instaladas correctamente ==="
