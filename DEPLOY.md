# Guía de Despliegue - AIRpipe B2B Quotation System

## Requisitos del Servidor (Hostinger VPS)

- **Sistema Operativo**: Ubuntu 20.04+ o Debian 11+
- **RAM**: Mínimo 2GB
- **CPU**: 1 vCPU mínimo
- **Disco**: 20GB SSD mínimo
- **Node.js**: v20.x
- **PostgreSQL**: 14+
- **Nginx**: Para proxy reverso y SSL

---

## Paso 1: Preparar el Servidor

### 1.1 Conectar por SSH
```bash
ssh root@tu-ip-vps
```

### 1.2 Actualizar sistema
```bash
apt update && apt upgrade -y
```

### 1.3 Instalar dependencias base
```bash
apt install -y curl git build-essential nginx certbot python3-certbot-nginx
```

---

## Paso 2: Instalar PostgreSQL

```bash
# Instalar PostgreSQL
apt install -y postgresql postgresql-contrib

# Iniciar servicio
systemctl start postgresql
systemctl enable postgresql

# Crear base de datos y usuario
sudo -u postgres psql
```

En PostgreSQL:
```sql
CREATE USER airpipe_user WITH PASSWORD 'tu_contraseña_segura';
CREATE DATABASE airpipe_db OWNER airpipe_user;
GRANT ALL PRIVILEGES ON DATABASE airpipe_db TO airpipe_user;
\q
```

---

## Paso 3: Instalar Node.js y PM2

```bash
# Instalar Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Verificar instalación
node -v
npm -v

# Instalar PM2 globalmente
npm install -g pm2
```

---

## Paso 4: Desplegar la Aplicación

### 4.1 Crear directorios
```bash
mkdir -p /var/www/airpipe
mkdir -p /var/log/airpipe
mkdir -p /var/www/airpipe/uploads/logos
```

### 4.2 Clonar o subir el código
```bash
cd /var/www/airpipe
# Opción A: Clonar desde repositorio
git clone https://tu-repositorio.git .

# Opción B: Subir con rsync desde tu máquina local
# rsync -avz --exclude node_modules --exclude .git ./ root@tu-ip:/var/www/airpipe/
```

### 4.3 Configurar variables de entorno
```bash
cp .env.example .env
nano .env
```

Editar con tus valores reales (ver `.env.example` para documentación completa):
```env
# OBLIGATORIAS
DATABASE_URL=postgresql://airpipe_user:tu_contraseña_segura@localhost:5432/airpipe_db
SESSION_SECRET=clave-generada-con-openssl-rand-base64-32

# EMAIL (obligatorio para OTP y notificaciones)
RESEND_API_KEY=re_tu_api_key_de_resend
RESEND_FROM_EMAIL=AIRpipe <noreply@tu-dominio.com>

# SERVIDOR
NODE_ENV=production
PORT=5000
APP_URL=https://tu-dominio.com
TRUST_PROXY=1

# OPCIONALES (para funcionalidades de IA)
# OPENAI_API_KEY=sk-tu_api_key
# QDRANT_URL=https://tu-cluster.qdrant.io:6333
# QDRANT_API_KEY=tu_api_key
```

### 4.4 Instalar dependencias y construir
```bash
npm ci
npm run build
```

### 4.5 Ejecutar migraciones de base de datos
```bash
npm run db:push
```

### 4.6 Sembrar datos iniciales (productos)
```bash
# Ejecutar el seeder para productos AIRpipe
node -e "import('./dist/seed.cjs').then(m => m.default())"
```

---

## Paso 5: Configurar PM2

```bash
# Iniciar la aplicación
pm2 start ecosystem.config.cjs --env production

# Guardar configuración
pm2 save

# Configurar inicio automático
pm2 startup
# Ejecutar el comando que te indica

# Verificar estado
pm2 status
pm2 logs airpipe-cotizaciones
```

---

## Paso 6: Configurar Nginx con SSL

### 6.1 Crear configuración inicial (HTTP)
```bash
nano /etc/nginx/sites-available/airpipe
```

Configuración inicial para obtener SSL:
```nginx
server {
    listen 80;
    server_name tu-dominio.com www.tu-dominio.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
    }

    client_max_body_size 10M;
}
```

### 6.2 Activar sitio
```bash
ln -s /etc/nginx/sites-available/airpipe /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx
```

### 6.3 Instalar Certificado SSL (Let's Encrypt)
```bash
certbot --nginx -d tu-dominio.com -d www.tu-dominio.com
```

**IMPORTANTE**: Cuando certbot pregunte, seleccionar la opción de **redirigir HTTP a HTTPS**.

Certbot modificará automáticamente tu configuración de Nginx para agregar:
- Certificados SSL
- Redirección de HTTP a HTTPS
- Configuración TLS segura

### 6.4 Agregar headers de seguridad (después de SSL)
Editar la configuración para agregar headers:
```bash
nano /etc/nginx/sites-available/airpipe
```

Agregar dentro del bloque `server` con SSL (443):
```nginx
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

Reiniciar nginx:
```bash
nginx -t && systemctl restart nginx
```

> **Nota**: Para una configuración completa de referencia, ver `nginx.conf.example` en el repositorio.

---

## Paso 8: Permisos y Seguridad

```bash
# Establecer propietario
chown -R www-data:www-data /var/www/airpipe
chown -R www-data:www-data /var/log/airpipe

# Permisos
chmod -R 755 /var/www/airpipe
chmod 600 /var/www/airpipe/.env

# Firewall (UFW)
ufw allow 22
ufw allow 80
ufw allow 443
ufw enable
```

---

## Comandos Útiles

### Logs
```bash
pm2 logs airpipe-cotizaciones
pm2 logs airpipe-cotizaciones --lines 100
```

### Reiniciar aplicación
```bash
pm2 restart airpipe-cotizaciones
```

### Actualizar código
```bash
cd /var/www/airpipe
git pull origin main
npm ci
npm run build
pm2 restart airpipe-cotizaciones
```

### Estado de servicios
```bash
pm2 status
systemctl status nginx
systemctl status postgresql
```

---

## Crear Usuario SuperAdmin

Después del primer despliegue, registrar el primer usuario y luego promoverlo a superadmin:

```bash
sudo -u postgres psql airpipe_db
```

```sql
UPDATE distributors SET role = 'superadmin', status = 'active' WHERE email = 'tu-email@ejemplo.com';
\q
```

---

## Solución de Problemas

### La aplicación no inicia
```bash
pm2 logs airpipe-cotizaciones --err
# Verificar que DATABASE_URL es correcto
# Verificar que el puerto 5000 no está en uso
```

### Error de conexión a base de datos
```bash
# Verificar PostgreSQL está corriendo
systemctl status postgresql

# Probar conexión
psql -U airpipe_user -h localhost -d airpipe_db
```

### Nginx muestra 502 Bad Gateway
```bash
# Verificar que la app está corriendo
pm2 status

# Verificar logs de nginx
tail -f /var/log/nginx/error.log
```

---

## Respaldos Automáticos

Crear script de respaldo:
```bash
nano /etc/cron.daily/airpipe-backup
```

```bash
#!/bin/bash
DATE=$(date +%Y%m%d)
BACKUP_DIR="/var/backups/airpipe"
mkdir -p $BACKUP_DIR

# Respaldo de base de datos
pg_dump -U airpipe_user airpipe_db > $BACKUP_DIR/db_$DATE.sql

# Respaldo de uploads
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz /var/www/airpipe/uploads

# Mantener solo últimos 7 días
find $BACKUP_DIR -type f -mtime +7 -delete
```

```bash
chmod +x /etc/cron.daily/airpipe-backup
```

---

## Diferencias entre Replit y VPS (Hostinger)

### Configuración Importante

Esta aplicación fue desarrollada en Replit y usa algunos conectores específicos de esa plataforma. Al migrar a Hostinger, debes configurar manualmente estas variables:

| Servicio | En Replit | En Hostinger (VPS) |
|----------|-----------|-------------------|
| **Email (Resend)** | Conector automático | Variable `RESEND_API_KEY` |
| **OpenAI** | `AI_INTEGRATIONS_OPENAI_API_KEY` | Variable `OPENAI_API_KEY` |
| **Base de datos** | Automático | Variable `DATABASE_URL` |
| **Sesiones** | Automático | Variable `SESSION_SECRET` |

### Variables de Entorno Requeridas en Hostinger

```env
# OBLIGATORIAS
DATABASE_URL=postgresql://usuario:contraseña@localhost:5432/airpipe_db
SESSION_SECRET=clave-aleatoria-de-32-caracteres

# PARA EMAIL (OTP y notificaciones)
RESEND_API_KEY=re_tu_api_key
RESEND_FROM_EMAIL=AIRpipe <noreply@tu-dominio.com>

# PARA FUNCIONALIDADES DE IA (opcional pero recomendado)
OPENAI_API_KEY=sk-tu_api_key

# PARA BÚSQUEDA SEMÁNTICA (opcional)
QDRANT_URL=https://tu-cluster.qdrant.io:6333
QDRANT_API_KEY=tu_api_key

# SERVIDOR
NODE_ENV=production
PORT=5000
APP_URL=https://tu-dominio.com
TRUST_PROXY=1
```

### Servicios Externos Necesarios

1. **Resend** (https://resend.com)
   - Crea una cuenta gratuita
   - Verifica tu dominio para enviar emails desde `@tu-dominio.com`
   - Obtén tu API Key

2. **OpenAI** (https://platform.openai.com) - Opcional
   - Para funcionalidades de chat con IA
   - Obtén una API Key con créditos

3. **Qdrant** (https://qdrant.io) - Opcional
   - Para búsqueda semántica de productos
   - Puedes usar Qdrant Cloud o instalarlo en tu VPS

### Datos Iniciales (Seed)

Cuando la aplicación inicia, automáticamente:
1. Crea los usuarios superadmin definidos en `server/scripts/seed-superadmin.ts`
2. Crea las categorías de productos
3. Carga los productos AIRpipe desde el archivo de datos

No necesitas ejecutar scripts adicionales de seed manualmente.

---

## Soporte

Para problemas con el sistema, contactar al administrador del sistema.
