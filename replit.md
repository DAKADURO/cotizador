# AIRpipe B2B Quotation System

## Overview
The AIRpipe B2B Quotation System is a bilingual (Spanish) platform designed for AIRpipe distributors. Its primary purpose is to streamline the quotation process, manage customer relationships, and provide essential sales support tools. The system incorporates enterprise-grade security features, including role-based access control (RBAC), a tiered discount system, project/lead registration with protection periods, and robust authentication with TOTP 2FA. The long-term vision includes advanced AI capabilities for technical assistance and document retrieval.

## User Preferences
- All UI text must be in Spanish
- Professional blue color scheme (#0284c7 primary)
- Clean, modern interface with AIRpipe branding

## System Architecture

### UI/UX Decisions
The system features a professional blue branding consistent with AIRpipe, aiming for a clean and modern user interface. The UI is built with React, Vite, TailwindCSS, and Shadcn/ui to ensure a responsive and aesthetically pleasing experience.

### Technical Implementations
The application is structured into a client-side (React + TypeScript) and a server-side (Express.js + TypeScript) component. Data persistence is handled by PostgreSQL with Drizzle ORM. PDF generation for quotes and purchase orders utilizes `pdf-lib`. State management on the frontend is managed by TanStack Query.

### Feature Specifications
- **Core Business Logic**: Implements a sophisticated tiered discount system (up to 65% for partners), margin control (10% to 100%), and a project protection mechanism (90-day exclusivity with 30-day updates). It also handles sales, cost price calculations, and optional installation costs.
- **Security & Authentication**: Features RBAC with 4 roles (superadmin, admin, distribuidor, asociado), password-based authentication, TOTP 2FA with backup codes, a user approval workflow, and comprehensive audit logging for sensitive actions. Session management uses httpOnly cookies.
- **Field Assistant**: Provides sales support tools including a Sizing Calculator for optimal pipe diameter, a Pre-Quote Generator for materials lists and pricing, and an AI Chat. The AI chat will offer natural language data extraction and technical support, with conversation history, sharing capabilities (WhatsApp, Email), and guardrails for input validation and rate limiting.
- **RAG (Retrieval-Augmented Generation)**: Integrates with a Qdrant vector database to answer technical questions using official AIRpipe documentation (PDFs, JSON). It uses OpenAI's `text-embedding-3-small` for embeddings and cites sources in its responses.
- **PWA (Progressive Web App)**: Installable on mobile devices, supports offline functionality with Service Worker caching. Includes manifest.json with app icons (72px-512px), shortcuts for Sizing Calculator and Pre-Quote, and an offline fallback page.
- **Offline Storage**: IndexedDB-based storage for pendingQuotes, cached products, and sizing history. Enables offline calculations and sync when online.
- **Analytics Dashboard**: Admin-only analytics panel (/admin/analytics) showing usage metrics (queries by type), API costs (embeddings, LLM), RAG performance (searches, scores), and time-based filtering (day/week/month). Uses Recharts for visualization.
- **Excel Import/Export**: Superadmin-only bulk product management:
  - Export products to XLSX by category with 6-column format (Número de Parte, Descripción, Diámetro pulg/mm, Precio USD, Activo)
  - 3-step import validation: validate → confirm → apply with atomic transactions
  - Price change alerts for variations >20%
  - Import history tracking with user, timestamp, and change summary
  - Deactivation (not deletion) of products missing from Excel
  - Max 5000 rows per import, globally unique itemCode validation
- **Calendar System**: Comprehensive calendar management with:
  - Multiple views: Month (grid), Week (7-day columns), Day (detailed single day), Agenda (upcoming events list)
  - Event CRUD with title, description, location, dates, times, all-day toggle
  - Recurring events: daily, weekly, monthly, yearly (RRULE format)
  - Context-based filtering: all, personal, negocio, familia
  - iCalendar import/export (.ics files) with 1MB size limit
  - Google Calendar OAuth integration with bidirectional sync (pull/push)
  - Virtual recurring instances displayed with proper mapping to original events

### Security Hardening (Phases 1-7)
- **Phase 1**: CSRF protection (double-submit cookies), session cookie hardening (httpOnly, secure, sameSite), CSP via Helmet, rate limiting with account lockout, sensitive data protection (AES-256-GCM encryption for 2FA secrets), backup integrity hashing
- **Phase 2.1**: 4-hour idle session timeout with automatic cleanup, session lastActivityAt tracking
- **Phase 2.2**: Account enumeration prevention (timing-safe bcrypt comparison with dummy hash for non-existent accounts, generic error messages on all auth failures)
- **Phase 2.3**: File upload security (magic byte validation for images, sanitized filenames with crypto random, MIME type verification). WebP validation checks both RIFF header and WEBP signature at offset 8.
- **Phase 3.1**: React ErrorBoundary wrapping entire app, smart query retry (network errors only, 2 retries with exponential backoff)
- **Phase 3.2**: Route modularization (routes.ts reduced from 3700 → 96 lines; 16 domain routers extracted: auth, calendar, admin, customers, projects, quotes, orders, notifications, distributors, assistant, categories, chat, rag, pre-quote, excel-products, campaigns)
- **Phase 3.3**: Database transaction utility (withTransaction wrapper applied to quote creation, order creation, 2FA enable/disable, backup code regeneration)
- **Phase 4**: Pino structured logging (with redaction for passwords/tokens/cookies), enhanced health endpoint with uptime and memory metrics. ALL console.log/error/warn replaced with Pino child loggers across all server files.
- **Phase 5**: Zod validation middleware (validate() with body/query/params sources, structured error responses). Connected to auth routes (forgot-password, reset-password, change-password), quote creation, and order creation routes. Validators in server/validators/.
- **Phase 6**: Graceful shutdown (SIGTERM/SIGINT with 10s timeout), X-API-Version header. Health check endpoints: /api/health (detailed), /api/health/live (liveness probe), /api/health/ready (readiness probe with DB check + config validation), /api/health/db (database connectivity)
- **Phase 7**: Vitest test suite (99 tests covering auth validators, business logic, security, encryption, error handling, email queue, and upload security)

### Enterprise Improvements (Blocks A-D)
- **Block A - Infrastructure & Fault Tolerance**:
  - PM2 cluster mode configuration (ecosystem.config.cjs) with configurable instances
  - Database connection pooling (max 20 connections, maxUses 7500, idle timeout 20s)
  - Resilient email queue service with exponential backoff retries (3 attempts max)
  - Email queue stats API endpoint for superadmins (/api/admin/email-queue/stats)
  - AES-256-GCM encrypted backups (optional, enabled when ENCRYPTION_KEY is set)
  - Automatic backup scheduler with node-cron (configurable via BACKUP_CRON_ENABLED)
  - Graceful shutdown enhanced: stops email queue, backup scheduler, closes DB pool
- **Block B - Deep Testing**:
  - Vitest config (vitest.config.ts) for server-side tests with path aliases
  - Auth validator tests (22 tests): forgotPassword, resetPassword, changePassword, 2FA schemas
  - Business logic tests (30 tests): quote/order validation, discount tiers, project protection, IVA
  - Security tests (47 tests): encryption round-trip, obfuscation, upload security, error handler, email queue, backup encryption
- **Block C - CI/CD & Monitoring**:
  - GitHub Actions CI pipeline (.github/workflows/ci.yml): lint, typecheck, test, security audit, build
  - Dependency review workflow (.github/workflows/dependency-review.yml)
  - In-app monitoring service (server/services/monitoring.ts): request metrics, error tracking, alerting
  - Metrics middleware: response time tracking, p95/p99 percentiles, status code breakdown
  - Auto-alerting: high error rate, slow responses, high memory usage
  - Metrics API endpoint for superadmins (/api/admin/metrics?period=60)
- **Block D - Agility & Maintainability**:
  - 56 database indexes across all tables (foreign keys, status columns, date fields)
  - ESLint + Prettier configuration for code quality
  - OpenAPI 3.0.3 specification endpoint (/api/openapi.json) with Swagger UI (/api/docs)
  - Environment variable validation updated with all new config vars

### Final Enterprise Improvements (FINAL.1-FINAL.5)
- **FINAL.1 - Redis Session Cache**:
  - Upstash Redis integration for session caching (optional, cache-aside pattern)
  - Graceful degradation: system operates without Redis using direct DB queries
  - Session cache with configurable TTL (default 4 hours matching idle timeout)
  - Integrated into auth middleware, login, logout, health check
  - Redis connection status in `/api/health` endpoint
  - Files: `server/utils/redis.ts`, `server/services/session-cache.ts`
- **FINAL.2 - pg-boss Persistent Job Queue**:
  - PostgreSQL-backed job queue using pg-boss (separate `pgboss` schema)
  - Replaces in-memory email queue for persistence across restarts
  - Triple fallback: pg-boss → legacy in-memory queue → direct send
  - OTP and password reset emails routed through job queue
  - Exponential backoff retries (3 attempts, 30s/120s/300s)
  - Job stats endpoint: `/api/admin/jobs/stats`
  - Files: `server/services/job-queue.ts`
- **FINAL.3 - Cache + Compression**:
  - gzip compression middleware (level 6, 1KB threshold, respects `x-no-compression`)
  - ETag middleware for API GET responses (MD5-based cache validation)
  - Static asset cache headers: immutable 1-year for JS/CSS/images, no-cache for HTML
  - `Vary: Accept-Encoding` header on all responses
  - Files: `server/middleware/etag.ts`, `server/static.ts`
- **FINAL.4 - OWASP Penetration Tests**:
  - 41 automated security tests covering OWASP Top 10 categories
  - A01: Broken Access Control (auth middleware, RBAC, CSRF)
  - A02: Cryptographic Failures (AES-256-GCM, IV randomness, tamper detection)
  - A03: Injection (SQL injection, XSS, path traversal, buffer overflow)
  - A04: Insecure Design (entropy, session IDs, backup codes, discount limits)
  - A05: Security Misconfiguration (Helmet, CORS, env validation)
  - A06: Vulnerable Components (dependency verification)
  - A07: Auth Failures (bcrypt, cost factor, enumeration prevention, 2FA encryption)
  - A08: Data Integrity (magic bytes, JPEG/PNG/WebP/GIF validation, backup hashing)
  - A09: Logging & Monitoring (Pino, metrics, health probes)
  - A10: SSRF (private IP/localhost blocking patterns)
  - File: `tests/pentest.test.ts`
- **FINAL.5 - Disaster Recovery Plan**:
  - Comprehensive DR documentation (`DISASTER-RECOVERY.md`)
  - RTO: 1 hour, RPO: 24 hours, MTTR: 30 minutes
  - Recovery procedures for 6 scenarios (server down, DB corruption, full loss, security breach, Redis failure, job queue failure)
  - Production checklist (pre-deploy, post-deploy, security, continuity)
  - Monitoring and alerting configuration guide
  - Environment variable reference
  - Emergency contact roles and DR testing schedule

### System Design Choices
The backend is modular, with separate services for LLM interactions, chat history, RAG, sharing, pre-quote generation, sizing calculations, email queue, job queue, monitoring, session cache, and backup scheduling. API routes are split across 17 domain-specific router files (auth, calendar, admin, customers, projects, quotes, orders, notifications, distributors, assistant, categories, chat, rag, pre-quote, excel-products, campaigns, openapi). The system includes robust backup and restore capabilities for superadmins, automated cleanup services, and comprehensive disaster recovery documentation.

## External Dependencies
- **Database**: PostgreSQL (with 56 performance indexes)
- **ORM**: Drizzle ORM
- **PDF Generation**: `pdf-lib`
- **AI/LLM**: OpenAI (gpt-4o for AI Chat, text-embedding-3-small for RAG embeddings)
- **Vector Database**: Qdrant Cloud (http://76.13.119.175:6333)
- **UI Frameworks**: React, TailwindCSS, Shadcn/ui
- **Frontend Build Tool**: Vite
- **Package Managers**: npm/yarn (implied by Node.js ecosystem)
- **Authentication**: Google Authenticator/Authy (for TOTP 2FA)
- **Communication**: WhatsApp (for sharing quotes), Email via Resend (with queue + retries)
- **Scheduled Tasks**: `node-cron` (for automatic cleanup + backup scheduling)
- **Process Manager**: PM2 (cluster mode)
- **Testing**: Vitest (161 tests across 7 files, including 41 OWASP pen tests)
- **CI/CD**: GitHub Actions (lint, test, audit, build)
- **Monitoring**: In-app metrics service with alerting
- **Caching**: Redis via Upstash (optional, cache-aside for sessions)
- **Job Queue**: pg-boss (PostgreSQL-backed persistent queue)
- **Compression**: gzip (level 6, 1KB threshold)
- **DR**: Documented plan with RTO 1h, RPO 24h