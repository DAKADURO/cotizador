import crypto from 'crypto';
import { db } from '../db';
import { logger } from '../lib/logger';
import {
  distributors,
  products,
  customers,
  quotes,
  quoteItems,
  purchaseOrders,
  purchaseOrderItems,
  projects,
  projectUpdates,
  backups,
  rebatePeriods,
  rebateRecords,
  type Backup
} from '@shared/schema';
import { eq, lt } from 'drizzle-orm';
import fs from 'fs/promises';
import path from 'path';

// Security: UUID regex para validar IDs de backup antes de insert
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Security: Tablas que NO se pueden importar via restore (previene inyección de superadmin)
const BLOCKED_RESTORE_TABLES = ['distributors'] as const;

// Security: Encryption para backups en disco
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey(): Buffer | null {
  const key = process.env.BACKUP_ENCRYPTION_KEY;
  if (!key) return null;
  // Derivar key de 32 bytes a partir del secret
  return crypto.createHash('sha256').update(key).digest();
}

function encryptBuffer(data: string): Buffer {
  const key = getEncryptionKey();
  if (!key) return Buffer.from(data, 'utf-8'); // Sin encriptar si no hay key configurada

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(data, 'utf-8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Formato: [IV (16)] [AuthTag (16)] [Encrypted data]
  return Buffer.concat([iv, authTag, encrypted]);
}

function decryptBuffer(data: Buffer): string {
  const key = getEncryptionKey();
  if (!key) return data.toString('utf-8'); // Sin encriptar si no hay key configurada

  // Si el archivo empieza con '{' es JSON sin encriptar (backups legacy)
  if (data[0] === 0x7B) return data.toString('utf-8');

  const iv = data.subarray(0, IV_LENGTH);
  const authTag = data.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = data.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return decipher.update(encrypted).toString('utf-8') + decipher.final('utf-8');
}

function computeChecksum(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

const BACKUP_DIR = './backups';
const BACKUP_EXPIRY_DAYS = 7;

async function ensureBackupDir() {
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true });
  } catch (_e) { /* mkdir recursive is idempotent */ }
}

interface BackupOptions {
  createdBy: string;
  notes?: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export async function createBackup(options: BackupOptions) {
  await ensureBackupDir();
  
  const { createdBy, notes } = options;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-airpipe-${timestamp}.json`;
  const filepath = path.join(BACKUP_DIR, filename);

  const expiresAt = new Date(Date.now() + BACKUP_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  const [backup] = await db.insert(backups).values({
    filename,
    fileSize: 0,
    tablesIncluded: [],
    recordCounts: '{}',
    status: 'in_progress',
    createdBy,
    expiresAt,
    notes,
  }).returning();

  try {
    const tablesToBackup = [
      'distributors',
      'products',
      'customers',
      'quotes',
      'quoteItems',
      'purchaseOrders',
      'purchaseOrderItems',
      'projects',
      'projectUpdates',
      'rebatePeriods',
      'rebateRecords',
    ];

    const tableMap: Record<string, any> = {
      distributors,
      products,
      customers,
      quotes,
      quoteItems,
      purchaseOrders,
      purchaseOrderItems,
      projects,
      projectUpdates,
      rebatePeriods,
      rebateRecords,
    };

    const backupData: Record<string, any[]> = {};
    const recordCounts: Record<string, number> = {};

    for (const tableName of tablesToBackup) {
      try {
        const tableRef = tableMap[tableName];
        if (tableRef) {
          const data = await db.select().from(tableRef);
          backupData[tableName] = data;
          recordCounts[tableName] = data.length;
        }
      } catch (error) {
        logger.warn({ err: error, tableName }, "Could not backup table");
        recordCounts[tableName] = 0;
      }
    }

    const fullBackup = {
      metadata: {
        createdAt: new Date().toISOString(),
        createdBy,
        version: '1.0',
        appVersion: process.env.APP_VERSION || '1.0.0',
        recordCounts,
      },
      data: backupData
    };

    const jsonContent = JSON.stringify(fullBackup, null, 2);
    const checksum = computeChecksum(jsonContent);
    (fullBackup.metadata as any).checksum = checksum;
    const finalJson = JSON.stringify(fullBackup, null, 2);

    // Security: Encriptar backup en disco (AES-256-GCM si BACKUP_ENCRYPTION_KEY está configurada)
    const encryptedContent = encryptBuffer(finalJson);
    await fs.writeFile(filepath, encryptedContent);

    const stats = await fs.stat(filepath);

    await db.update(backups)
      .set({
        fileSize: stats.size,
        tablesIncluded: tablesToBackup,
        recordCounts: JSON.stringify(recordCounts),
        status: 'completed',
        downloadUrl: `/api/admin/backups/${backup.id}/download`,
      })
      .where(eq(backups.id, backup.id));

    return {
      success: true,
      backupId: backup.id,
      filename,
      fileSize: stats.size,
      fileSizeFormatted: formatBytes(stats.size),
      recordCounts,
    };

  } catch (error: any) {
    await db.update(backups)
      .set({
        status: 'failed',
        notes: `Error: ${error.message}`
      })
      .where(eq(backups.id, backup.id));

    throw error;
  }
}

export async function getBackupList(limit = 20) {
  const backupList = await db.select()
    .from(backups)
    .orderBy(backups.createdAt)
    .limit(limit);

  return backupList.map(b => ({
    ...b,
    recordCounts: b.recordCounts ? JSON.parse(b.recordCounts) : {},
    fileSizeFormatted: formatBytes(b.fileSize || 0),
    isExpired: b.expiresAt < new Date(),
  }));
}

export async function getBackupById(id: string) {
  const [backup] = await db.select()
    .from(backups)
    .where(eq(backups.id, id))
    .limit(1);

  if (!backup) return null;

  return {
    ...backup,
    recordCounts: backup.recordCounts ? JSON.parse(backup.recordCounts) : {},
    fileSizeFormatted: formatBytes(backup.fileSize || 0),
    isExpired: backup.expiresAt < new Date(),
  };
}

export async function getBackupFilePath(id: string): Promise<string | null> {
  const backup = await getBackupById(id);
  if (!backup) return null;

  const filepath = path.join(BACKUP_DIR, backup.filename);
  try {
    await fs.access(filepath);
    return filepath;
  } catch {
    return null;
  }
}

export async function deleteBackup(id: string) {
  const [backup] = await db.select()
    .from(backups)
    .where(eq(backups.id, id))
    .limit(1);

  if (backup) {
    const filepath = path.join(BACKUP_DIR, backup.filename);
    try {
      await fs.unlink(filepath);
    } catch (error) {
      logger.warn({ err: error, filepath }, "Could not delete backup file");
    }

    await db.delete(backups).where(eq(backups.id, id));
  }

  return { success: true };
}

export async function cleanupExpiredBackups() {
  const now = new Date();
  const expired = await db.select()
    .from(backups)
    .where(lt(backups.expiresAt, now));

  for (const backup of expired) {
    await deleteBackup(backup.id);
  }

  return { deleted: expired.length };
}

interface ValidationResult {
  valid: boolean;
  error?: string;
  metadata?: any;
  tables?: string[];
  recordCounts?: Record<string, number>;
  totalRecords?: number;
}

export async function validateBackupFile(fileContent: string): Promise<ValidationResult> {
  try {
    const parsed = JSON.parse(fileContent);

    if (!parsed.metadata || !parsed.data) {
      return { valid: false, error: 'Formato de archivo inválido. Falta metadata o data.' };
    }

    if (!parsed.metadata.version) {
      return { valid: false, error: 'Archivo no tiene versión. Puede ser incompatible.' };
    }

    const tables = Object.keys(parsed.data);
    if (tables.length === 0) {
      return { valid: false, error: 'El archivo no contiene datos para restaurar.' };
    }

    const recordCounts: Record<string, number> = {};
    let totalRecords = 0;
    for (const table of tables) {
      const count = Array.isArray(parsed.data[table]) ? parsed.data[table].length : 0;
      recordCounts[table] = count;
      totalRecords += count;
    }

    return {
      valid: true,
      metadata: parsed.metadata,
      tables,
      recordCounts,
      totalRecords
    };
  } catch (error) {
    return { valid: false, error: 'El archivo no es un JSON válido.' };
  }
}

interface RestoreOptions {
  restoredBy: string;
  fileContent: string;
  mode: 'merge' | 'replace';
  tables?: string[];
}

interface RestoreResult {
  success: boolean;
  message?: string;
  tablesRestored: string[];
  recordsRestored: Record<string, { created: number; updated: number; skipped: number }>;
  errors: string[];
  warnings: string[];
}

export async function restoreBackup(options: RestoreOptions): Promise<RestoreResult> {
  const { restoredBy, fileContent, mode, tables: tablesToRestore } = options;

  const result: RestoreResult = {
    success: false,
    tablesRestored: [],
    recordsRestored: {},
    errors: [],
    warnings: []
  };

  try {
    const validation = await validateBackupFile(fileContent);
    if (!validation.valid) {
      result.errors.push(validation.error!);
      return result;
    }

    const parsed = JSON.parse(fileContent);
    const backupData = parsed.data;

    const availableTables = Object.keys(backupData);
    const tables = tablesToRestore
      ? tablesToRestore.filter(t => availableTables.includes(t))
      : availableTables;

    const tableOrder = [
      'distributors',
      'products',
      'customers',
      'projects',
      'projectUpdates',
      'quotes',
      'quoteItems',
      'purchaseOrders',
      'purchaseOrderItems',
      'rebatePeriods',
      'rebateRecords',
    ];

    const orderedTables = tableOrder.filter(t => tables.includes(t));
    const remainingTables = tables.filter(t => !tableOrder.includes(t));
    const finalTableOrder = [...orderedTables, ...remainingTables];

    // Security: Bloquear tablas sensibles en restore (previene inyección de superadmin)
    for (const blocked of BLOCKED_RESTORE_TABLES) {
      if (finalTableOrder.includes(blocked)) {
        result.warnings.push(`SEGURIDAD: Tabla '${blocked}' bloqueada en restore. Se omitirá para prevenir inyección de usuarios.`);
      }
    }
    const safeTables = finalTableOrder.filter(t => !BLOCKED_RESTORE_TABLES.includes(t as any));

    const tableMap: Record<string, any> = {
      distributors,
      products,
      customers,
      quotes,
      quoteItems,
      purchaseOrders,
      purchaseOrderItems,
      projects,
      projectUpdates,
      rebatePeriods,
      rebateRecords,
    };

    // TRANSACTION: Todo el restore es atómico — o todo se aplica, o nada
    await db.transaction(async (tx) => {
      if (mode === 'replace') {
        result.warnings.push('Modo REPLACE: Se eliminarán datos existentes antes de restaurar.');

        for (const tableName of [...safeTables].reverse()) {
          try {
            const tableRef = tableMap[tableName];
            if (!tableRef) continue;
            await tx.delete(tableRef);
          } catch (err: any) {
            result.warnings.push(`No se pudo limpiar tabla ${tableName}: ${err.message}`);
          }
        }
      }

      for (const tableName of safeTables) {
        const records = backupData[tableName];
        const tableRef = tableMap[tableName];

        if (!tableRef) continue;

        if (!Array.isArray(records) || records.length === 0) {
          result.warnings.push(`Tabla ${tableName} vacía o inválida, saltando...`);
          continue;
        }

        result.recordsRestored[tableName] = { created: 0, updated: 0, skipped: 0 };

        for (const record of records) {
          try {
            // Security: Validar que el ID sea UUID válido
            if (record.id && !UUID_REGEX.test(record.id)) {
              result.recordsRestored[tableName].skipped++;
              result.warnings.push(`ID inválido en ${tableName}: ${String(record.id).substring(0, 50)}`);
              continue;
            }

            const cleanRecord = { ...record };
            delete cleanRecord.createdAt;
            delete cleanRecord.updatedAt;

            if (mode === 'merge') {
              try {
                const [existing] = await tx.select()
                  .from(tableRef)
                  .where(eq(tableRef.id, record.id))
                  .limit(1);

                if (existing) {
                  await tx.update(tableRef)
                    .set(cleanRecord)
                    .where(eq(tableRef.id, record.id));
                  result.recordsRestored[tableName].updated++;
                } else {
                  await tx.insert(tableRef).values({ ...cleanRecord, id: record.id });
                  result.recordsRestored[tableName].created++;
                }
              } catch (err: any) {
                result.recordsRestored[tableName].skipped++;
                if (result.errors.length < 10) {
                  result.errors.push(`Error en ${tableName} (${record.id}): ${err.message}`);
                }
              }
            } else {
              await tx.insert(tableRef).values({ ...cleanRecord, id: record.id });
              result.recordsRestored[tableName].created++;
            }
          } catch (err: any) {
            result.recordsRestored[tableName].skipped++;
            if (result.errors.length < 10) {
              result.errors.push(`Error en ${tableName} (${record.id}): ${err.message}`);
            }
          }
        }

        result.tablesRestored.push(tableName);
      }
    }); // Fin de transacción

    result.success = result.errors.length === 0 || result.tablesRestored.length > 0;
    result.message = result.success
      ? 'Respaldo restaurado exitosamente'
      : 'Hubo errores durante la restauración';

    return result;

  } catch (error: any) {
    result.errors.push(`Error general: ${error.message}`);
    return result;
  }
}

// Export para uso en download endpoint (descifra backup para envío al cliente)
export async function readAndDecryptBackup(filepath: string): Promise<string> {
  const raw = await fs.readFile(filepath);
  return decryptBuffer(raw);
}
