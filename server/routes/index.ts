/**
 * Route module registry — Enterprise modular routing
 *
 * Pattern: Each module exports a register(app) function.
 * This file orchestrates registration in the correct order.
 *
 * Benefits:
 * - Each module is independently testable
 * - Merge conflicts are minimized
 * - New modules can be added without touching existing code
 * - Shared utilities live in utils.ts
 *
 * TODO: Migrate remaining routes from ../routes.ts into modules here.
 * Currently routes.ts still contains all endpoints but imports shared utilities from ./utils.ts.
 * As modules are extracted, they should be registered below.
 */

export { sanitizeDistributor, sanitizeInput, pickAllowedFields, validateEmail, validateUUIDParam, requireSuperAdmin, validateMagicBytes, ALLOWED_DISTRIBUTOR_FIELDS, ALLOWED_CUSTOMER_FIELDS, ALLOWED_PROJECT_FIELDS } from './utils';
