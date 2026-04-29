#!/bin/bash
# ===========================================
# AIRpipe - Setup para VPS Hostinger
# ===========================================

set -e

echo "=== AIRpipe Hostinger Setup ==="

# 1. Verificar Node.js 20+
echo "Verificando Node.js..."
node -v || { echo "ERROR: Instalar Node.js 20+"; exit 1; }
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo "ERROR: Se requiere Node.js 20+. Version actual: $(node -v)"
    exit 1
fi
echo "Node.js $(node -v) OK"

# 2. Crear directorio de logs si no existe
mkdir -p logs

# 3. Instalar dependencias
echo "Instalando dependencias..."
npm ci --production=false

# 4. Build
echo "Ejecutando build..."
npm run build

# 5. Verificar que dist/ existe
if [ ! -d "dist" ] || [ ! -f "dist/index.cjs" ]; then
    echo "ERROR: Build failed - dist/index.cjs no existe"
    exit 1
fi
echo "Build completado exitosamente"

# 6. Instalar PM2 global si no existe
echo "Verificando PM2..."
which pm2 || npm install -g pm2
echo "PM2 instalado"

# 7. Detener instancia anterior si existe
pm2 delete airpipe 2>/dev/null || true

# 8. Iniciar con PM2
echo "Iniciando servidor con PM2..."
pm2 start ecosystem.config.js --env production

# 9. Guardar configuracion PM2
pm2 save

# 10. Configurar PM2 para iniciar en boot (opcional)
echo ""
echo "Para que PM2 inicie automaticamente en boot, ejecuta:"
echo "  pm2 startup"
echo "  pm2 save"
echo ""

echo "=== Deploy completado ==="
echo ""
echo "Comandos utiles:"
echo "  pm2 logs airpipe        # Ver logs"
echo "  pm2 restart airpipe     # Reiniciar"
echo "  pm2 status              # Ver estado"
echo ""
echo "Verificar endpoints:"
echo "  curl http://localhost:5000/api/health"
echo "  curl http://localhost:5000/api/health/db"
