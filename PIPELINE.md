# Setup del CodePipeline para Fase (Gantt)

Este proyecto usa **AWS CodePipeline** con **GitHub -> CodeBuild -> CodeDeploy -> EC2**.

## Arquitectura del pipeline

```
GitHub (push)  =>  CodePipeline  =>  CodeBuild (build)  =>  S3 (artefacto)  =>  CodeDeploy (deploy a EC2)
```

## Prerequisitos en AWS

Antes de crear el pipeline necesitas:

### 1. Una instancia EC2 (Amazon Linux 2023)
- **AMI:** Amazon Linux 2023
- **Tipo:** t3.small o superior (better-sqlite3 compila al instalar)
- **Security Group:** Puerto 22 (SSH), 80 (HTTP), 3001 (app)
- **IAM Role:** Adjunta una role con la politica `AmazonS3ReadOnlyAccess` y `AmazonSSMManagedInstanceCore`

### 2. Un bucket S3 para artefactos
- Crea un bucket S3 (ej: `gantt-fase-pipeline-artifacts`)
- Bloquea acceso publico

### 3. Conexion con GitHub
- Ve a CodePipeline > Settings > Connections
- Crea una nueva conexion a GitHub
- Autoriza el repo `tu-usuario/gantt`

## Paso a paso para crear el pipeline

### Paso 1: Preparar la instancia EC2
Conectate por SSH y ejecuta el script de setup:
```bash
ssh ec2-user@<ip-de-la-instancia>
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.2/install.sh | bash
# Cierra y reabre la sesion, luego:
./scripts/setup-ec2.sh
```

### Paso 2: Crear la aplicacion en CodeDeploy
1. Ve a **CodeDeploy > Applications > Create application**
2. Nombre: `gantt-fase`
3. Plataforma: **EC2/On-premises**
4. Crea un **Deployment Group**:
   - Nombre: `gantt-fase-prod`
   - Service Role: crea un rol con `AWSCodeDeployRole`
   - Deployment type: **In-place**
   - Environment: **Amazon EC2 instances**
   - Tag key: `Name`, Tag value: el nombre de tu instancia EC2
   - Desmarca Load Balancer (no usamos uno)

### Paso 3: Crear el proyecto en CodeBuild
1. Ve a **CodeBuild > Build projects > Create build project**
2. Nombre: `gantt-fase-build`
3. Source: usa el pipeline (se configura despues)
4. Environment:
   - Imagen gestionada
   - OS: **Amazon Linux**
   - Runtime: **Standard**
   - Imagen: `aws/codebuild/standard:7.0`
5. Buildspec: **Usar el buildspec.yml del repo**
6. Artifacts: **Amazon S3** -> el bucket que creaste, formato Zip

### Paso 4: Crear el pipeline en CodePipeline
1. Ve a **CodePipeline > Pipelines > Create pipeline**
2. Nombre: `gantt-fase-pipeline`
3. Service Role: crear nuevo rol

**Source stage:**
- Provider: **GitHub (via GitHub App)**
- Conexion: la que creaste antes
- Repositorio: `tu-usuario/gantt`
- Branch: `main`

**Build stage:**
- Provider: **AWS CodeBuild**
- Proyecto: `gantt-fase-build`

**Deploy stage:**
- Provider: **AWS CodeDeploy**
- Aplicacion: `gantt-fase`
- Deployment Group: `gantt-fase-prod`

### Paso 5: Crear el trigger
El pipeline se ejecuta automaticamente en cada push a `main`. No necesitas configuracion adicional.

## Variables de entorno en produccion

Crea un archivo `/home/ec2-user/gantt/backend/.env` en la instancia EC2:

```env
PORT=3001
JWT_SECRET=tu-secreto-largo-y-aleatorio-aqui
```

O mejor, usa **AWS Systems Manager Parameter Store** para secretos sensibles.

## Archivos creados

```
gantt/
├── buildspec.yml              # Instrucciones para CodeBuild
├── appspec.yml                # Instrucciones para CodeDeploy
└── scripts/
    ├── setup-ec2.sh           # Configuracion inicial unica del EC2
    ├── before_install.sh      # Limpia despliegues anteriores
    ├── after_install.sh       # Instala dependencias del backend
    ├── application_stop.sh    # Detiene la app con PM2
    └── application_start.sh   # Inicia la app con PM2
```

## Flujo de un despliegue

1. Haces `git push` a `main`
2. CodePipeline detecta el cambio (o se lanza manualmente)
3. CodeBuild:
   - `npm ci` en raiz
   - `npm run build` (Vite genera dist/)
   - `npm ci --production` en backend
   - Empaqueta `dist/` + `backend/` + `appspec.yml` + `scripts/` en un ZIP
   - Sube el ZIP a S3
4. CodeDeploy:
   - Copia los archivos a `/home/ec2-user/gantt/`
   - Ejecuta `before_install.sh` (limpia)
   - Ejecuta `after_install.sh` (instala deps)
   - Ejecuta `application_stop.sh` (detiene PM2)
   - Ejecuta `application_start.sh` (inicia con PM2)

## Notas importantes

- **SQLite:** La base de datos vive en `/home/ec2-user/gantt/backend/data.db`. No se borra entre despliegues. Haz backups periodicos.
- **PM2:** Gestiona el proceso de Node.js. Si la app crashea, PM2 la reinicia automaticamente.
- **better-sqlite3:** Compila al hacer `npm ci`. La instancia EC2 necesita `gcc` y `make` (vienen en Amazon Linux por defecto).
- **Puerto:** La app corre en el puerto 3001. Configura el Security Group y opcionalmente un reverse proxy con Nginx.
