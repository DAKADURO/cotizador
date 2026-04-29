const fs = require('fs');
const path = require('path');

// Cargar variables de .env manualmente (PM2 no usa dotenv)
function loadEnvFile() {
  const envPath = path.resolve(__dirname, '.env');
  if (!fs.existsSync(envPath)) {
    console.warn('⚠️  .env file not found at', envPath);
    return {};
  }

  const envVars = {};
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    // Remover comillas envolventes
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    envVars[key] = value;
  }
  return envVars;
}

const env = loadEnvFile();

module.exports = {
  apps: [
    {
      name: 'airpipe-b2b',
      script: 'dist/index.cjs',
      cwd: __dirname,

      // Fork mode (single instance — suficiente para B2B)
      exec_mode: 'fork',
      instances: 1,

      // Environment
      env: {
        NODE_ENV: 'production',
        ...env,
      },

      // Graceful shutdown
      kill_timeout: 30000,
      listen_timeout: 10000,
      shutdown_with_message: true,

      // Auto-restart
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 5000,

      // Logs
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: path.resolve(__dirname, 'logs/airpipe-error.log'),
      out_file: path.resolve(__dirname, 'logs/airpipe-out.log'),
      merge_logs: true,

      // Log rotation (requiere pm2-logrotate instalado)
      max_size: '10M',
      retain: 5,

      // Watch deshabilitado en produccion
      watch: false,
    },
  ],
};
