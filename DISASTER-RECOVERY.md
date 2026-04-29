# AIRpipe B2B - Plan de Recuperación ante Desastres (DR)

## 1. Objetivos de Recuperación

| Métrica | Objetivo | Descripción |
|---------|----------|-------------|
| **RTO** (Recovery Time Objective) | 1 hora | Tiempo máximo para restaurar el servicio |
| **RPO** (Recovery Point Objective) | 24 horas | Pérdida máxima de datos aceptable |
| **MTTR** (Mean Time to Repair) | 30 minutos | Tiempo promedio de reparación |

## 2. Arquitectura de Respaldos

### 2.1 Respaldos Automáticos
- **Frecuencia**: Diaria a las 02:00 AM (configurable via `BACKUP_CRON_SCHEDULE`)
- **Limpieza**: Semanal los domingos a las 03:00 AM (configurable via `BACKUP_CLEANUP_SCHEDULE`)
- **Retención**: 7 días por defecto (configurable via `BACKUP_EXPIRY_DAYS`)
- **Encriptación**: AES-256-GCM cuando `ENCRYPTION_KEY` está configurada
- **Ubicación**: `./backups/` en el servidor

### 2.2 Datos Incluidos en Respaldos
- Distribuidores (sin contraseñas ni secretos 2FA)
- Productos y categorías
- Cotizaciones y órdenes de compra
- Clientes
- Proyectos registrados
- Eventos de calendario
- Historial de auditoría
- Campañas de email

### 2.3 Datos Excluidos (por seguridad)
- Hashes de contraseñas
- Secretos de 2FA
- Códigos de respaldo 2FA
- Tokens de reset de contraseña
- Sesiones activas

## 3. Procedimientos de Recuperación

### 3.1 Caída del Servidor

**Síntomas**: La aplicación no responde, health check falla.

**Pasos**:
1. Verificar estado del servicio:
   ```bash
   curl https://[DOMAIN]/api/health/live
   curl https://[DOMAIN]/api/health/ready
   ```
2. Verificar logs del servidor:
   ```bash
   pm2 logs airpipe-b2b
   ```
3. Reiniciar la aplicación:
   ```bash
   pm2 restart airpipe-b2b
   ```
4. Si persiste, verificar conectividad de base de datos:
   ```bash
   curl https://[DOMAIN]/api/health/db
   ```
5. Verificar que Redis esté disponible (opcional, el sistema funciona sin él):
   ```bash
   curl https://[DOMAIN]/api/health | jq '.redis'
   ```

### 3.2 Corrupción de Base de Datos

**Pasos**:
1. Detener la aplicación:
   ```bash
   pm2 stop airpipe-b2b
   ```
2. Crear backup de emergencia del estado actual (si es posible):
   ```bash
   pg_dump $DATABASE_URL > emergency-backup-$(date +%Y%m%d-%H%M%S).sql
   ```
3. Restaurar desde el último respaldo bueno:
   - Acceder a `/admin/backups` en la interfaz
   - Seleccionar el respaldo más reciente
   - Validar el respaldo antes de restaurar
   - Seleccionar modo "replace" para restauración completa
4. Reiniciar la aplicación:
   ```bash
   pm2 restart airpipe-b2b
   ```
5. Verificar integridad de datos post-restauración

### 3.3 Pérdida del Servidor Completo

**Pasos**:
1. Aprovisionar nuevo servidor con Node.js 20+, PostgreSQL 16+
2. Clonar repositorio desde Git
3. Instalar dependencias:
   ```bash
   npm install
   ```
4. Configurar variables de entorno (ver sección 5)
5. Ejecutar migraciones:
   ```bash
   npm run db:push
   ```
6. Restaurar datos desde último respaldo:
   - Copiar archivo de respaldo al directorio `./backups/`
   - Usar endpoint POST `/api/admin/backups/restore`
7. Verificar:
   ```bash
   curl http://localhost:5000/api/health/ready
   ```

### 3.4 Compromiso de Seguridad

**Pasos inmediatos**:
1. Revocar todas las sesiones activas (DELETE en tabla `sessions`)
2. Rotar el `CSRF_SECRET`
3. Rotar el `ENCRYPTION_KEY` (regenerar secretos 2FA de usuarios)
4. Rotar el `SESSION_SECRET`
5. Forzar cambio de contraseña para todos los usuarios
6. Revisar audit logs en `/api/admin/audit-logs`
7. Revisar métricas de seguridad en `/api/admin/metrics`

### 3.5 Falla de Redis (Caché de Sesiones)

**Impacto**: Mínimo - el sistema opera sin Redis con fallback a base de datos.

**Pasos**:
1. Verificar estado de Redis en health endpoint
2. El sistema degrada automáticamente a consultas directas a DB
3. Reconectar Redis cuando esté disponible
4. Las sesiones se recrearán en caché automáticamente

### 3.6 Falla de Cola de Jobs (pg-boss)

**Impacto**: Los emails se envían por fallback directo o cola en memoria.

**Pasos**:
1. Verificar estadísticas en `/api/admin/jobs/stats`
2. El sistema tiene triple fallback: pg-boss -> cola en memoria -> envío directo
3. Reiniciar la aplicación para reinicializar pg-boss
4. Los jobs pendientes se reintentan automáticamente

## 4. Monitoreo y Alertas

### 4.1 Endpoints de Salud
| Endpoint | Propósito | Frecuencia sugerida |
|----------|-----------|-------------------|
| `/api/health/live` | Liveness probe | Cada 30s |
| `/api/health/ready` | Readiness probe | Cada 60s |
| `/api/health/db` | Conectividad DB | Cada 60s |
| `/api/health` | Estado completo | Cada 5 min |

### 4.2 Alertas Automáticas
El sistema de monitoreo genera alertas cuando:
- Tasa de errores > 10% en ventana de 5 minutos
- Tiempo de respuesta p95 > 5000ms
- Uso de memoria > 90%

### 4.3 Métricas Disponibles
- Solicitudes por endpoint, método y código de estado
- Tiempos de respuesta (promedio, p95, p99)
- Errores por ruta y código de estado
- Métricas del sistema (CPU, memoria, uptime)

## 5. Variables de Entorno Críticas

### Obligatorias
| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Conexión PostgreSQL |
| `SESSION_SECRET` | Secreto para firmar sesiones |
| `RESEND_API_KEY` | API key de Resend para emails |
| `RESEND_FROM_EMAIL` | Email remitente |

### Seguridad
| Variable | Descripción |
|----------|-------------|
| `CSRF_SECRET` | Secreto para tokens CSRF |
| `ENCRYPTION_KEY` | Clave AES-256 (64 hex chars) para encriptar backups y 2FA |

### Opcionales (Alta Disponibilidad)
| Variable | Descripción |
|----------|-------------|
| `UPSTASH_REDIS_URL` | URL de Redis para caché de sesiones |
| `BACKUP_CRON_ENABLED` | Habilitar respaldos automáticos (`true`) |
| `BACKUP_CRON_SCHEDULE` | Cron de respaldos (default: `0 2 * * *`) |
| `BACKUP_CLEANUP_SCHEDULE` | Cron de limpieza (default: `0 3 * * 0`) |
| `BACKUP_EXPIRY_DAYS` | Días de retención (default: `7`) |

## 6. Checklist de Producción

### Pre-Despliegue
- [ ] Variables de entorno configuradas
- [ ] `ENCRYPTION_KEY` generada y almacenada de forma segura
- [ ] `SESSION_SECRET` configurado (no el default)
- [ ] `CSRF_SECRET` configurado
- [ ] Base de datos PostgreSQL disponible y accesible
- [ ] Migraciones ejecutadas (`npm run db:push`)
- [ ] Superadmin creado
- [ ] SSL/TLS configurado

### Post-Despliegue
- [ ] Health check responde OK (`/api/health/ready`)
- [ ] Base de datos conectada (`/api/health/db`)
- [ ] Login funciona correctamente
- [ ] Respaldos automáticos habilitados
- [ ] Primer respaldo manual creado
- [ ] Emails se envían correctamente
- [ ] Redis conectado (si disponible)
- [ ] Cola de jobs operativa
- [ ] Logs estructurados visibles

### Seguridad
- [ ] Helmet configurado (CSP, HSTS, X-Frame-Options)
- [ ] Rate limiting activo
- [ ] CSRF protection habilitada
- [ ] Sesiones con httpOnly, secure, sameSite
- [ ] X-Powered-By deshabilitado
- [ ] Compresión gzip habilitada
- [ ] ETag caching configurado
- [ ] Audit logging operativo

### Continuidad
- [ ] Primer respaldo exitoso
- [ ] Restauración probada desde respaldo
- [ ] Procedimiento DR documentado y comunicado
- [ ] Contactos de emergencia actualizados
- [ ] Monitoreo de alertas configurado

## 7. Contactos de Emergencia

| Rol | Responsabilidad |
|-----|----------------|
| Administrador de Sistema | Reiniciar servicios, restaurar backups |
| DBA | Problemas de base de datos, queries pesadas |
| Seguridad | Incidentes de seguridad, rotación de secretos |
| Negocio | Comunicación a distribuidores, decisiones de prioridad |

## 8. Frecuencia de Pruebas DR

| Prueba | Frecuencia |
|--------|-----------|
| Restauración de backup | Mensual |
| Failover de Redis | Trimestral |
| Recuperación completa | Semestral |
| Rotación de secretos | Trimestral |
| Revisión de este documento | Trimestral |

---

*Última actualización: Febrero 2026*
*Versión del sistema: 1.0.0*
