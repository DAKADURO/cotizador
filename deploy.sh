#!/bin/bash

# AIRpipe B2B Quotation System - Deployment Script for Hostinger VPS
# Usage: ./deploy.sh

set -e

APP_DIR="/var/www/airpipe"
LOG_DIR="/var/log/airpipe"
BACKUP_DIR="/var/backups/airpipe"
NODE_VERSION="20"

echo "========================================"
echo "AIRpipe B2B - Deployment Script"
echo "========================================"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo "Please run as root (sudo ./deploy.sh)"
    exit 1
fi

# Create directories
echo "[1/8] Creating directories..."
mkdir -p $APP_DIR
mkdir -p $LOG_DIR
mkdir -p $BACKUP_DIR
mkdir -p $APP_DIR/uploads/logos

# Install Node.js if not present
if ! command -v node &> /dev/null; then
    echo "[2/8] Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_$NODE_VERSION.x | bash -
    apt-get install -y nodejs
else
    echo "[2/8] Node.js already installed: $(node -v)"
fi

# Install PM2 globally if not present
if ! command -v pm2 &> /dev/null; then
    echo "[3/8] Installing PM2..."
    npm install -g pm2
else
    echo "[3/8] PM2 already installed"
fi

# Navigate to app directory
cd $APP_DIR

# Install dependencies
echo "[4/8] Installing dependencies..."
npm ci --production=false

# Build the application
echo "[5/8] Building application..."
npm run build

# Run database migrations
echo "[6/8] Running database migrations..."
npm run db:push

# Set correct permissions
echo "[7/8] Setting permissions..."
chown -R www-data:www-data $APP_DIR
chown -R www-data:www-data $LOG_DIR
chmod -R 755 $APP_DIR
chmod -R 755 $LOG_DIR

# Start/Restart with PM2
echo "[8/8] Starting application with PM2..."
pm2 delete airpipe-cotizaciones 2>/dev/null || true
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup

echo ""
echo "========================================"
echo "Deployment completed successfully!"
echo "========================================"
echo ""
echo "Application is running on port 5000"
echo "Use 'pm2 logs airpipe-cotizaciones' to view logs"
echo "Use 'pm2 status' to check application status"
echo ""
echo "Next steps:"
echo "1. Configure nginx (see nginx.conf.example)"
echo "2. Install SSL certificate with certbot"
echo "3. Set up environment variables in .env"
echo ""
