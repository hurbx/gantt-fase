#!/bin/bash
set -e
APP_DIR="/home/ec2-user/gantt"

cat > "$APP_DIR/.env" << 'EOF'
PORT=3001
JWT_SECRET=c6a336fcd6b70bb33c482e0d471cba31a41ca930107102fc54c9d0a786ace00f1768ca92dc492fdea600946bbb0f9b44700d26053110fe0822b55b933b621f79
EOF

chmod 600 "$APP_DIR/.env"
chown ec2-user:ec2-user "$APP_DIR/.env"
echo ".env creado en $APP_DIR/.env"
