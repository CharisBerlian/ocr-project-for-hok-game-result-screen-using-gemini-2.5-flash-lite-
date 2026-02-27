import { describe, it, expect, vi, afterAll } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import * as extract from '../src/extract';
import { processImage } from '../src/imageProcessor';
import { parseClaudeResponse } from '../src/parser';
import { MatchResult } from '../src/schemas';

describe('Integration Test Pipeline', () => {
  const TEST_IMAGE_PATH = path.join(__dirname, 'test-image.png');
  const MOCK_RESPONSE: MatchResult = {
    o: 'VICTORY',
    a: Array(5).fill(null).map((_, i) => ({
      ign: `Team1Player${i}`,
      k: 10,
      d: 2,
      a: 5
    })),
    b: Array(5).fill(null).map((_, i) => ({
      ign: `Team2Player${i}`,
      k: 2,
      d: 10,
      a: 1
    }))
  };

  afterAll(async () => {
    // Clean up test image if it exists
    try {
      await fs.unlink(TEST_IMAGE_PATH);
    } catch (e) {
      // Ignore
    }
  });

  it('should run through the full pipeline with a mocked API', async () => {
    // 1. Create a test image using sharp
    await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 3,
        background: { r: 255, g: 0, b: 0 }
      }
    })
    .png()
    .toFile(TEST_IMAGE_PATH);

    // 2. Mock extractFromImage
    const extractSpy = vi.spyOn(extract, 'extractFromImage').mockResolvedValue(
      `\`\`\`json\n${JSON.stringify(MOCK_RESPONSE)}\n\`\`\``
    );

    // 3. Run Pipeline components
    // This mimics the flow in src/index.ts:processFile
    
    // 3a. Preprocess image
    const buffer = await processImage(TEST_IMAGE_PATH);
    expect(buffer).toBeDefined();
    expect(buffer.length).toBeGreaterThan(0);

    // 3b. Extract from "Claude" (mocked)
    const rawResponse = await extract.extractFromImage(buffer);
    expect(extractSpy).toHaveBeenCalledWith(buffer);

    // 3c. Parse response
    const result = parseClaudeResponse(rawResponse);

    // 4. Verify output
    expect(result).toEqual(MOCK_RESPONSE);
    expect(result.o).toBe('VICTORY');
    expect(result.a).toHaveLength(5);
    expect(result.b).toHaveLength(5);
  });
});
