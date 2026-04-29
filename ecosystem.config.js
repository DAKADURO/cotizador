module.exports = {
  apps: [{
    name: 'b2b-quote-system',
    script: './dist/index.cjs',
    instances: process.env.PM2_INSTANCES || 'max',
    exec_mode: 'cluster',
    max_memory_restart: '512M',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s',
    kill_timeout: 5000,
    listen_timeout: 10000,
    autorestart: true,
    watch: false,
    merge_logs: true,
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_file: './logs/pm2-combined.log',
    time: true,
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000
    }
  }]
};
