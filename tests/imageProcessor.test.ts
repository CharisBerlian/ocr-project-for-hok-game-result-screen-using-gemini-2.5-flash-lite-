import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { processImage } from '../src/imageProcessor';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

describe('imageProcessor', () => {
  const testDir = path.resolve('tests/temp');
  const largeImagePath = path.join(testDir, 'large.png');

  beforeAll(async () => {
    await fs.mkdir(testDir, { recursive: true });
    // Create a large test image (2000x1000)
    await sharp({
      create: {
        width: 2000,
        height: 1000,
        channels: 4,
        background: { r: 255, g: 0, b: 0, alpha: 1 }
      }
    })
    .png()
    .toFile(largeImagePath);
  });

  afterAll(async () => {
    // Clean up temporary files
    try {
      await fs.unlink(largeImagePath);
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors — directory may already be gone
    }
  });

  it('should resize large image to ≤1568px longest edge', async () => {
    const buffer = await processImage(largeImagePath);
    const metadata = await sharp(buffer).metadata();

    expect(metadata.width).toBeLessThanOrEqual(1568);
    expect(metadata.height).toBeLessThanOrEqual(1568);
    // Longest edge should be exactly 1568 since we started with 2000
    expect(Math.max(metadata.width ?? 0, metadata.height ?? 0)).toBe(1568);
  });

  it('should output WebP format (check buffer signature)', async () => {
    const buffer = await processImage(largeImagePath);

    // WebP files start with "RIFF" (0x52 0x49 0x46 0x46)
    // and have "WEBP" at offset 8 (0x57 0x45 0x42 0x50)
    expect(buffer.slice(0, 4).toString()).toBe('RIFF');
    expect(buffer.slice(8, 12).toString()).toBe('WEBP');
  });

  it('should output buffer < 5MB', async () => {
    const buffer = await processImage(largeImagePath);
    const fiveMB = 5 * 1024 * 1024;

    expect(buffer.length).toBeLessThan(fiveMB);
  });

  it('should throw error for non-existent file', async () => {
    const nonExistentPath = path.join(testDir, 'does-not-exist.png');
    await expect(processImage(nonExistentPath)).rejects.toThrow();
  });
});
