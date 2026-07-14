#!/bin/bash
set -e

echo "============================================"
echo "  Setup inicial del EC2 para Fase (Gantt)"
echo "============================================"

# 1. Actualizar sistema
echo "=== Actualizando paquetes del sistema ==="
sudo yum update -y

# 2. Instalar Node.js 22 via nvm
echo "=== Instalando NVM y Node.js 22 ==="
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.2/install.sh | bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
nvm install 22
nvm alias default 22
nvm use 22

# 3. Instalar PM2 globalmente
echo "=== Instalando PM2 ==="
npm install -g pm2

# 4. Crear estructura de directorios
echo "=== Creando estructura de directorios ==="
mkdir -p /home/ec2-user/gantt/logs
mkdir -p /home/ec2-user/gantt/dist
mkdir -p /home/ec2-user/gantt/backend

# 5. Instalar CodeDeploy Agent
echo "=== Instalando CodeDeploy Agent ==="
sudo yum install -y ruby wget
CODEDEPLOY_BIN="/opt/codedeploy-agent/bin/codedeploy-agent"
if [ ! -f "$CODEDEPLOY_BIN" ]; then
  wget https://aws-codedeploy-us-east-1.s3.us-east-1.amazonaws.com/latest/install
  chmod +x ./install
  sudo ./install auto
  rm -f ./install
  sudo systemctl enable codedeploy-agent
  sudo systemctl start codedeploy-agent
fi

# 6. Configurar PM2 para reinicio automatico al boot
echo "=== Configurando PM2 para arranque automatico ==="
pm2 startup systemd -u ec2-user --hp /home/ec2-user
pm2 save

echo "============================================"
echo "  Setup completado!"
echo "  Recuerda configurar las variables:"
echo "    JWT_SECRET en Parameter Store o .env"
echo "============================================"
