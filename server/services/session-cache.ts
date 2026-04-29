import { getRedis } from '../utils/redis';

const SESSION_PREFIX = 'session:';
const SESSION_TTL = 4 * 60 * 60;

export interface CachedSession {
  id: string;
  distributorId: string;
  role: string;
  lastActivityAt: string;
  expiresAt: string;
}

export async function getCachedSession(token: string): Promise<CachedSession | null> {
  const redis = getRedis();
  if (!redis) return null;

  try {
    const data = await redis.get(SESSION_PREFIX + token);
    if (!data) return null;
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export async function setCachedSession(token: string, session: CachedSession): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.setex(SESSION_PREFIX + token, SESSION_TTL, JSON.stringify(session));
  } catch {
  }
}

export async function deleteCachedSession(token: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.del(SESSION_PREFIX + token);
  } catch {
  }
}

export async function refreshSessionTTL(token: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.expire(SESSION_PREFIX + token, SESSION_TTL);
  } catch {
  }
}
