import Redis from 'ioredis';
import logger from './logger';

const log = logger.child({ module: 'redis' });

let redisClient: Redis | null = null;

export function getRedis(): Redis | null {
  if (!process.env.REDIS_URL) {
    return null;
  }

  if (!redisClient) {
    const url = process.env.REDIS_URL!;
    const isUpstash = url.includes('upstash.io');
    const isTLS = url.startsWith('rediss://') || isUpstash;
    log.info({ isTLS, isUpstash }, 'Creating Redis client');
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 500, 3000);
      },
      connectTimeout: 10000,
      keepAlive: 30000,
      lazyConnect: false,
      enableOfflineQueue: true,
      ...(isTLS ? { tls: { rejectUnauthorized: false } } : {}),
    });

    redisClient.on('error', (err) => {
      log.warn({ err }, 'Redis connection error - falling back to DB sessions');
    });

    redisClient.on('connect', () => {
      log.info('Redis connected successfully');
    });
  }

  return redisClient;
}

export async function connectRedis(): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    log.info('REDIS_URL not configured - sessions will use DB only');
    return false;
  }
  try {
    await redis.ping();
    log.info('Redis ping successful - cache active');
    return true;
  } catch (err) {
    log.warn({ err }, 'Redis unavailable - sessions will use DB only');
    return false;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
    }
    redisClient = null;
    log.info('Redis disconnected');
  }
}

export function isRedisConnected(): boolean {
  return redisClient !== null && redisClient.status === 'ready';
}
