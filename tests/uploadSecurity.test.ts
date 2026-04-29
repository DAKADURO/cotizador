import { describe, it, expect } from "vitest";
import { validateMagicBytes, sanitizeFilename } from "../server/utils/uploadSecurity";

describe("validateMagicBytes", () => {
  it("validates PNG files correctly", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
    expect(validateMagicBytes(pngHeader, "image/png")).toBe(true);
  });

  it("validates JPEG files correctly", () => {
    const jpegHeader = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]);
    expect(validateMagicBytes(jpegHeader, "image/jpeg")).toBe(true);
  });

  it("rejects mismatched mime types", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
    expect(validateMagicBytes(pngHeader, "image/jpeg")).toBe(false);
  });

  it("rejects unknown mime types", () => {
    const data = Buffer.from([0x00, 0x01, 0x02, 0x03]);
    expect(validateMagicBytes(data, "application/pdf")).toBe(false);
  });

  it("rejects empty buffers", () => {
    expect(validateMagicBytes(Buffer.alloc(0), "image/png")).toBe(false);
  });

  it("rejects too-small buffers", () => {
    const tooSmall = Buffer.from([0x89, 0x50]);
    expect(validateMagicBytes(tooSmall, "image/png")).toBe(false);
  });

  it("validates WebP files with RIFF+WEBP signature", () => {
    const webpHeader = Buffer.alloc(12);
    webpHeader.write('RIFF', 0, 'ascii');
    webpHeader.writeUInt32LE(1000, 4);
    webpHeader.write('WEBP', 8, 'ascii');
    expect(validateMagicBytes(webpHeader, "image/webp")).toBe(true);
  });

  it("rejects non-WebP RIFF files (e.g. AVI)", () => {
    const aviHeader = Buffer.alloc(12);
    aviHeader.write('RIFF', 0, 'ascii');
    aviHeader.writeUInt32LE(1000, 4);
    aviHeader.write('AVI ', 8, 'ascii');
    expect(validateMagicBytes(aviHeader, "image/webp")).toBe(false);
  });

  it("rejects truncated WebP header", () => {
    const truncated = Buffer.from('RIFF');
    expect(validateMagicBytes(truncated, "image/webp")).toBe(false);
  });
});

describe("sanitizeFilename", () => {
  it("generates unique filenames", () => {
    const name1 = sanitizeFilename("photo.jpg");
    const name2 = sanitizeFilename("photo.jpg");
    expect(name1).not.toBe(name2);
  });

  it("preserves file extension", () => {
    const name = sanitizeFilename("document.png");
    expect(name).toMatch(/\.png$/);
  });

  it("converts extension to lowercase", () => {
    const name = sanitizeFilename("IMAGE.JPG");
    expect(name).toMatch(/\.jpg$/);
  });

  it("strips special characters from extension", () => {
    const name = sanitizeFilename("file.j%pg");
    expect(name).toMatch(/\.jpg$/);
  });

  it("handles files without extension", () => {
    const name = sanitizeFilename("noext");
    expect(name).toMatch(/^\d+-[a-f0-9]+$/);
  });
});
