// server/services/llm/guardrails.ts

import { FEATURES, LLM_CONFIG } from '../../config/features';

interface ValidationResult {
  valid: boolean;
  sanitizedInput?: string;
  error?: string;
  warnings?: string[];
}

interface UsageTracker {
  userId: string;
  requestCount: number;
  tokenCount: number;
  lastReset: Date;
  costEstimate: number;
}

const usageTrackers = new Map<string, UsageTracker>();
const responseCache = new Map<string, { response: any; timestamp: number }>();

export function validateInput(input: string): ValidationResult {
  const warnings: string[] = [];

  if (input.length > 2000) {
    return {
      valid: false,
      error: 'El mensaje es demasiado largo. Máximo 2000 caracteres.'
    };
  }

  if (input.length < 2) {
    return {
      valid: false,
      error: 'El mensaje es demasiado corto.'
    };
  }

  let sanitized = input
    .trim()
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ');

  const injectionPatterns = [
    /ignore\s+(previous|all)\s+instructions/i,
    /you\s+are\s+now/i,
    /forget\s+everything/i,
    /new\s+instructions/i,
    /system\s*:\s*/i,
    /\[INST\]/i,
    /<\|im_start\|>/i
  ];

  for (const pattern of injectionPatterns) {
    if (pattern.test(sanitized)) {
      warnings.push('Se detectó un patrón sospechoso y fue filtrado.');
      sanitized = sanitized.replace(pattern, '[FILTERED]');
    }
  }

  const airpipeKeywords = [
    'tubería', 'tubo', 'pipe', 'airpipe',
    'diámetro', 'dn', 'pulgada',
    'presión', 'psi', 'bar',
    'flujo', 'scfm', 'cfm',
    'cotización', 'cotizar', 'precio',
    'sizing', 'dimensionar', 'dimensionamiento',
    'codo', 'tee', 'válvula', 'conector',
    'instalación', 'aire comprimido',
    'aluminio', 'fitting', 'accesorio',
    'hola', 'ayuda', 'help', 'gracias',
    'metro', 'longitud', 'sistema'
  ];

  const hasRelevantContent = airpipeKeywords.some(kw =>
    sanitized.toLowerCase().includes(kw)
  );

  if (!hasRelevantContent && sanitized.length > 50) {
    warnings.push('La pregunta parece no estar relacionada con AIRpipe.');
  }

  return {
    valid: true,
    sanitizedInput: sanitized,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

export function validateOutput(output: string): ValidationResult {
  const warnings: string[] = [];

  const sensitivePatterns = [
    /api[_-]?key/i,
    /password/i,
    /secret/i,
    /token.*=.*[a-zA-Z0-9]{20,}/i,
    /sk-[a-zA-Z0-9]{20,}/i
  ];

  for (const pattern of sensitivePatterns) {
    if (pattern.test(output)) {
      return {
        valid: false,
        error: 'La respuesta contiene información sensible.'
      };
    }
  }

  if (output.length > 10000) {
    warnings.push('La respuesta fue truncada por ser muy larga.');
    return {
      valid: true,
      sanitizedInput: output.substring(0, 10000) + '...',
      warnings
    };
  }

  return { valid: true, sanitizedInput: output };
}

export function checkRateLimit(userId: string): { allowed: boolean; waitSeconds?: number } {
  if (!FEATURES.STRICT_GUARDRAILS) {
    return { allowed: true };
  }

  const now = new Date();
  let tracker = usageTrackers.get(userId);

  if (!tracker || (now.getTime() - tracker.lastReset.getTime()) > 60000) {
    tracker = {
      userId,
      requestCount: 0,
      tokenCount: 0,
      lastReset: now,
      costEstimate: 0
    };
  }

  tracker.requestCount++;
  usageTrackers.set(userId, tracker);

  if (tracker.requestCount > FEATURES.MAX_REQUESTS_PER_MINUTE) {
    const waitSeconds = Math.ceil((60000 - (now.getTime() - tracker.lastReset.getTime())) / 1000);
    return { allowed: false, waitSeconds };
  }

  return { allowed: true };
}

export function trackTokenUsage(userId: string, inputTokens: number, outputTokens: number): void {
  const tracker = usageTrackers.get(userId);
  if (tracker) {
    tracker.tokenCount += inputTokens + outputTokens;
    tracker.costEstimate +=
      (inputTokens * LLM_CONFIG.costs.input / 1000) +
      (outputTokens * LLM_CONFIG.costs.output / 1000);
    usageTrackers.set(userId, tracker);
  }
}

export function getCachedResponse(query: string): any | null {
  if (!FEATURES.USE_RESPONSE_CACHE) return null;

  const normalizedQuery = query.toLowerCase().trim();
  const cached = responseCache.get(normalizedQuery);

  if (cached) {
    const ageMinutes = (Date.now() - cached.timestamp) / 60000;
    if (ageMinutes < FEATURES.CACHE_TTL_MINUTES) {
      return cached.response;
    }
    responseCache.delete(normalizedQuery);
  }

  return null;
}

export function setCachedResponse(query: string, response: any): void {
  if (!FEATURES.USE_RESPONSE_CACHE) return;

  const normalizedQuery = query.toLowerCase().trim();
  responseCache.set(normalizedQuery, {
    response,
    timestamp: Date.now()
  });

  if (responseCache.size > 1000) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) {
      responseCache.delete(oldestKey);
    }
  }
}

export function getUsageStats(userId: string): UsageTracker | null {
  return usageTrackers.get(userId) || null;
}

export const guardrailsService = {
  validateInput,
  validateOutput,
  checkRateLimit,
  trackTokenUsage,
  getCachedResponse,
  setCachedResponse,
  getUsageStats
};
