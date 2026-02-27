import fs from 'node:fs/promises';
import path from 'node:path';
import { processImage } from './imageProcessor';
import { extractFromImage } from './extract';
import { parseLLMResponse } from './parser';
import { retryWithBackoff } from './retry';
import { config } from './config';

const SCREENSHOTS_DIR = config.screenshotsDir;
const OUTPUT_DIR = config.outputDir;
const FAILED_DIR = config.failedDir;

async function ensureDirs() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.mkdir(FAILED_DIR, { recursive: true });
}

async function processFile(filePath: string) {
  const fileName = path.basename(filePath);
  const baseName = path.parse(fileName).name;
  const outputPath = path.join(OUTPUT_DIR, `${baseName}.json`);

  console.log(`\nProcessing: ${fileName}`);

  try {
    // 1. Preprocess image
    const buffer = await processImage(filePath);

    // 2. Extract with Gemini + Retry
    const rawResponse = await retryWithBackoff(async () => {
      const raw = await extractFromImage(buffer);
      // Parse inside the retry loop so transient JSON/schema issues are retried
      return parseLLMResponse(raw);
    });

    // 3. Save result
    await fs.writeFile(outputPath, JSON.stringify(rawResponse, null, 2));
    console.log(`✅ Success: Result saved to ${outputPath}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed: ${fileName}`, error instanceof Error ? error.message : error);

    // Copy to failed folder for manual inspection
    const failedPath = path.join(FAILED_DIR, fileName);
    try {
      await fs.copyFile(filePath, failedPath);
      console.log(`   Original copied to ${failedPath}`);
    } catch (copyError) {
      console.error(`   Error copying to failed folder:`, copyError);
    }
    return false;
  }
}

async function main() {
  await ensureDirs();

  const args = process.argv.slice(2);
  let filesToProcess: string[] = [];

  if (args.length > 0) {
    // Single file or specific files mode
    filesToProcess = args.map(arg => path.resolve(arg));
  } else {
    // Directory mode — scan SCREENSHOTS_DIR
    const files = await fs.readdir(SCREENSHOTS_DIR);
    filesToProcess = files
      .filter(file => /\.(png|jpe?g|webp)$/i.test(file))
      .map(file => path.join(SCREENSHOTS_DIR, file));
  }

  if (filesToProcess.length === 0) {
    console.log('No images found to process.');
    return;
  }

  console.log(`Starting OCR Pipeline. Found ${filesToProcess.length} images.`);

  let successCount = 0;
  let failureCount = 0;
  const failures: string[] = [];

  for (const file of filesToProcess) {
    const success = await processFile(file);
    if (success) {
      successCount++;
    } else {
      failureCount++;
      failures.push(path.basename(file));
    }
  }

  console.log('\n' + '='.repeat(30));
  console.log('Final Summary:');
  console.log(`- Total: ${filesToProcess.length}`);
  console.log(`- Success: ${successCount}`);
  console.log(`- Failure: ${failureCount}`);

  if (failures.length > 0) {
    console.log('\nFailed Files:');
    failures.forEach(f => console.log(`  - ${f}`));
  }
  console.log('='.repeat(30));
}

main().catch(error => {
  console.error('Fatal error in main pipeline:', error);
  process.exit(1);
});
