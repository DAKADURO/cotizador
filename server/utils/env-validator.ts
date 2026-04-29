import logger from './logger';

const log = logger.child({ module: 'env-validator' });

interface EnvConfig {
  required: string[];
  optional: string[];
  fallbacks: Record<string, string[]>;
}

const envConfig: EnvConfig = {
  required: [
    'DATABASE_URL',
    'SESSION_SECRET'
  ],
  optional: [
    'RESEND_API_KEY',
    'RESEND_FROM_EMAIL',
    'QDRANT_URL',
    'QDRANT_API_KEY',
    'NODE_ENV',
    'ENCRYPTION_KEY',
    'CSRF_SECRET',
    'BACKUP_CRON_ENABLED',
    'BACKUP_RETENTION_DAYS',
    'PM2_INSTANCES',
    'DB_POOL_MAX',
    'ALERT_ERROR_RATE_THRESHOLD',
    'ALERT_RESPONSE_TIME_MS',
    'ALERT_MEMORY_PERCENT',
    'REDIS_URL',
  ],
  fallbacks: {
    'OPENAI_API_KEY': ['AI_INTEGRATIONS_OPENAI_API_KEY', 'OPENAI_API_KEY'],
  }
};

export function validateEnv(): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const key of envConfig.required) {
    if (!process.env[key]) {
      errors.push(`Variable requerida faltante: ${key}`);
    }
  }

  for (const key of envConfig.optional) {
    if (!process.env[key]) {
      warnings.push(`Variable opcional no configurada: ${key}`);
    }
  }

  for (const [target, sources] of Object.entries(envConfig.fallbacks)) {
    let value: string | undefined;
    for (const source of sources) {
      if (process.env[source]) {
        value = process.env[source];
        if (source !== target) {
          log.info({ source, target }, 'Using environment variable fallback');
        }
        break;
      }
    }
    if (value) {
      process.env[target] = value;
    } else {
      warnings.push(`Ningún fallback encontrado para ${target}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

export function getEnvWithFallback(key: string, fallbacks: string[] = []): string | undefined {
  if (process.env[key]) return process.env[key];

  for (const fallback of fallbacks) {
    if (process.env[fallback]) {
      return process.env[fallback];
    }
  }

  return undefined;
}

export function requireEnv(key: string, fallbacks: string[] = []): string {
  const value = getEnvWithFallback(key, fallbacks);
  if (!value) {
    throw new Error(`Variable de entorno requerida no encontrada: ${key} (fallbacks: ${fallbacks.join(', ')})`);
  }
  return value;
}
