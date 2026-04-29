import { db } from '../db';
import { sql } from 'drizzle-orm';
import logger from '../utils/logger';

const log = logger.child({ module: 'pre-deploy-check' });

async function preDeployCheck() {
  log.info('PRE-DEPLOYMENT CHECKLIST');

  const checks: { name: string; check: () => Promise<boolean> }[] = [
    {
      name: 'Variables de entorno requeridas',
      check: async () => {
        const required = ['DATABASE_URL', 'SESSION_SECRET'];
        const missing = required.filter(k => !process.env[k]);
        if (missing.length) {
          log.warn({ missing }, 'Missing required environment variables');
          return false;
        }
        return true;
      }
    },
    {
      name: 'Conexión a base de datos',
      check: async () => {
        try {
          await db.execute(sql`SELECT 1`);
          return true;
        } catch (error) {
          log.error({ err: error }, 'Database connection check failed');
          return false;
        }
      }
    },
    {
      name: 'OpenAI API key',
      check: async () => {
        const key = process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
        if (!key) {
          log.warn('No OpenAI API key found');
          return false;
        }
        return true;
      }
    },
    {
      name: 'Qdrant configurado',
      check: async () => {
        const url = process.env.QDRANT_URL;
        if (!url) {
          log.warn('QDRANT_URL not configured');
          return false;
        }
        try {
          const response = await fetch(`${url}/collections`, {
            headers: process.env.QDRANT_API_KEY 
              ? { 'api-key': process.env.QDRANT_API_KEY }
              : {}
          });
          return response.ok;
        } catch (error) {
          log.error({ err: error }, 'Error connecting to Qdrant');
          return false;
        }
      }
    }
  ];

  let allPassed = true;
  let criticalFailed = false;

  for (const { name, check } of checks) {
    try {
      const passed = await check();
      log.info({ check: name, passed }, 'Check result');
      if (!passed) {
        allPassed = false;
        if (name.includes('base de datos') || name.includes('requeridas')) {
          criticalFailed = true;
        }
      }
    } catch (error) {
      log.error({ err: error, check: name }, 'Check error');
      allPassed = false;
    }
  }

  if (criticalFailed) {
    log.error('Critical checks failed - do not deploy');
    process.exit(1);
  } else if (allPassed) {
    log.info('All checks passed - ready for deploy');
    process.exit(0);
  } else {
    log.warn('Some checks failed - review before deploy');
    process.exit(0);
  }
}

preDeployCheck().catch(err => {
  log.error({ err }, 'Error running pre-deploy check');
  process.exit(1);
});
