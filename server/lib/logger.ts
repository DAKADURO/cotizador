/**
 * Re-export — Single source of truth is server/utils/logger.ts
 *
 * Este archivo existe para backward-compatibility con imports de routes/.
 * Ambos paths resuelven al mismo logger:
 *   import { logger } from '../lib/logger';    // routes/
 *   import { logger } from '../utils/logger';  // legacy
 */
export { logger, createChildLogger } from "../utils/logger";
export { default } from "../utils/logger";
