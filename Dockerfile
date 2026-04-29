# ── Stage 1: Build ──────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar solo package files primero (cache de dependencias)
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

# Copiar código fuente y compilar
COPY . .
RUN npm run build

# Limpiar dev dependencies
RUN npm prune --production

# ── Stage 2: Production ────────────────────────────────────────
FROM node:20-alpine AS production

# Seguridad: usuario non-root
RUN addgroup -g 1001 -S airpipe && \
    adduser -S airpipe -u 1001 -G airpipe

WORKDIR /app

# Copiar solo lo necesario del builder
COPY --from=builder --chown=airpipe:airpipe /app/dist ./dist
COPY --from=builder --chown=airpipe:airpipe /app/node_modules ./node_modules
COPY --from=builder --chown=airpipe:airpipe /app/package.json ./

# Crear directorios necesarios con permisos correctos
RUN mkdir -p /app/backups /app/public/logos && \
    chown -R airpipe:airpipe /app/backups /app/public

USER airpipe

EXPOSE 5000

# Health check integrado
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD wget -q --spider http://localhost:5000/health || exit 1

ENV NODE_ENV=production
CMD ["node", "dist/index.cjs"]
