import path from 'path';
import crypto from 'crypto';

const MAGIC_BYTES: Record<string, Buffer[]> = {
  'image/jpeg': [Buffer.from([0xFF, 0xD8, 0xFF])],
  'image/jpg': [Buffer.from([0xFF, 0xD8, 0xFF])],
  'image/png': [Buffer.from([0x89, 0x50, 0x4E, 0x47])],
  'image/gif': [Buffer.from('GIF87a'), Buffer.from('GIF89a')],
};

export function validateMagicBytes(buffer: Buffer, declaredMime: string): boolean {
  if (declaredMime === 'image/webp') {
    if (buffer.length < 12) return false;
    const riff = buffer.subarray(0, 4).toString('ascii');
    const webp = buffer.subarray(8, 12).toString('ascii');
    return riff === 'RIFF' && webp === 'WEBP';
  }

  const signatures = MAGIC_BYTES[declaredMime];
  if (!signatures) return false;

  return signatures.some(sig => {
    if (buffer.length < sig.length) return false;
    return buffer.subarray(0, sig.length).equals(sig);
  });
}

export function sanitizeFilename(original: string): string {
  const ext = path.extname(original).toLowerCase();
  const safeExt = ext.replace(/[^a-z0-9.]/gi, '');
  const uniqueId = crypto.randomBytes(8).toString('hex');
  return `${Date.now()}-${uniqueId}${safeExt}`;
}

export async function validateUploadedFile(
  filePath: string,
  declaredMime: string,
  fs: typeof import('fs')
): Promise<boolean> {
  try {
    const fd = fs.openSync(filePath, 'r');
    const header = Buffer.alloc(12);
    fs.readSync(fd, header, 0, 12, 0);
    fs.closeSync(fd);
    return validateMagicBytes(header, declaredMime);
  } catch {
    return false;
  }
}
