# AIRpipe - Guía de Despliegue en VPS Hostinger

## Requisitos Previos

- VPS con Ubuntu 20.04+ o similar
- Node.js 20+
- PostgreSQL 14+
- Nginx instalado
- Dominio apuntando al VPS (ej: proairpipe.mx)

## Paso 1: Preparar el Servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verificar version
node -v  # Debe ser v20.x.x

# Instalar PM2 globalmente
npm install -g pm2
```

## Paso 2: Configurar Base de Datos

```bash
# Si PostgreSQL no está instalado
sudo apt install postgresql postgresql-contrib

# Crear usuario y base de datos
sudo -u postgres psql
CREATE USER airpipe WITH PASSWORD 'tu-password-seguro';
CREATE DATABASE airpipe_db OWNER airpipe;
GRANT ALL PRIVILEGES ON DATABASE airpipe_db TO airpipe;
\q
```

## Paso 3: Clonar y Configurar el Proyecto

```bash
# Clonar repositorio
cd /var/www
git clone <tu-repositorio> airpipe
cd airpipe

# Crear archivo .env
cp .env.example .env
nano .env
```

### Variables de Entorno Requeridas para Producción

```env
# Base de datos
DATABASE_URL=postgresql://airpipe:tu-password@localhost:5432/airpipe_db

# Session (generar con: openssl rand -base64 32)
SESSION_SECRET=tu-clave-secreta-muy-larga-y-segura

# Producción
NODE_ENV=production
PORT=5000

# VPS/Nginx
APP_URL=https://proairpipe.mx
TRUST_PROXY=1

# Email (opcional pero recomendado)
RESEND_API_KEY=re_xxxxx
RESEND_FROM_EMAIL=AIRpipe <noreply@proairpipe.mx>
```

## Paso 4: Ejecutar Despliegue

```bash
# Dar permisos al script
chmod +x deploy/hostinger-setup.sh

# Ejecutar
./deploy/hostinger-setup.sh
```

## Paso 5: Configurar Nginx

```bash
# Copiar configuración
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/airpipe

# Editar dominios si es necesario
sudo nano /etc/nginx/sites-available/airpipe

# Habilitar sitio
sudo ln -s /etc/nginx/sites-available/airpipe /etc/nginx/sites-enabled/

# Probar configuración
sudo nginx -t

# Recargar Nginx
sudo systemctl reload nginx
```

## Paso 6: Configurar SSL (HTTPS)

```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx

# Obtener certificado
sudo certbot --nginx -d proairpipe.mx -d www.proairpipe.mx

# Renovación automática (ya está configurada por Certbot)
```

## Verificación Post-Despliegue

```bash
# 1. Verificar que el servidor responde
curl https://proairpipe.mx/api/health

# 2. Verificar conexión a BD
curl https://proairpipe.mx/api/health/db

# 3. Probar login (debe devolver JSON, no HTML)
curl -X POST https://proairpipe.mx/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test"}' \
  -v

# 4. Ver logs de PM2
pm2 logs airpipe --lines 50
```

## Comandos Útiles de PM2

```bash
# Ver estado
pm2 status

# Ver logs en tiempo real
pm2 logs airpipe

# Reiniciar aplicación
pm2 restart airpipe

# Detener aplicación
pm2 stop airpipe

# Ver métricas
pm2 monit
```

## Actualizar la Aplicación

```bash
cd /var/www/airpipe

# Obtener cambios
git pull

# Reinstalar dependencias (si cambiaron)
npm ci --production=false

# Rebuild
npm run build

# Reiniciar
pm2 restart airpipe
```

## Solución de Problemas

### Error 503 Service Unavailable

1. Verificar que PM2 está corriendo: `pm2 status`
2. Verificar logs: `pm2 logs airpipe`
3. Verificar que Nginx puede conectar: `curl http://127.0.0.1:5000/api/health`

### Error de Base de Datos

1. Verificar conexión: `curl https://proairpipe.mx/api/health/db`
2. Verificar credenciales en `.env`
3. Verificar que PostgreSQL está corriendo: `sudo systemctl status postgresql`

### Cookies no funcionan

1. Verificar `TRUST_PROXY=1` en `.env`
2. Verificar que el dominio usa HTTPS
3. Verificar headers de Nginx (X-Forwarded-Proto)
