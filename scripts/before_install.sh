#!/bin/bash
set -e

APP_DIR="/home/ec2-user/gantt"

echo "=== Limpiando despliegue anterior ==="

[ -d "$APP_DIR/dist" ] && rm -rf "$APP_DIR/dist"
[ -d "$APP_DIR/backend" ] && rm -rf "$APP_DIR/backend"
[ -d "$APP_DIR/scripts" ] && rm -rf "$APP_DIR/scripts"

echo "=== Directorio $APP_DIR preparado ==="
