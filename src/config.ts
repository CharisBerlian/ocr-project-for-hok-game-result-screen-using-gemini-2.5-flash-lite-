import 'dotenv/config';
import { z } from 'zod';

const RawEnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  GITHUB_TOKEN: z.string().min(1).optional(),
  DEEPSEEK_API_KEY: z.string().min(1).optional(),
  SCREENSHOTS_DIR: z.string().min(1).default('screenshots'),
  OUTPUT_DIR: z.string().min(1).default('output'),
  FAILED_DIR: z.string().min(1).default('failed'),
});

const env = RawEnvSchema.parse(process.env);

// Require at least one AI API key
if (!env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY && !env.GITHUB_TOKEN && !env.DEEPSEEK_API_KEY) {
  throw new Error(
    'No API key found. Please add at least GEMINI_API_KEY to your .env file.'
  );
}

export const config = {
  geminiApiKey: env.GEMINI_API_KEY,
  anthropicApiKey: env.ANTHROPIC_API_KEY,
  githubToken: env.GITHUB_TOKEN,
  deepseekApiKey: env.DEEPSEEK_API_KEY,
  screenshotsDir: env.SCREENSHOTS_DIR,
  outputDir: env.OUTPUT_DIR,
  failedDir: env.FAILED_DIR,
} as const;
