import 'dotenv/config';

export const config = {
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  githubToken: process.env.GITHUB_TOKEN,
  deepseekApiKey: process.env.DEEPSEEK_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY
};

const keys = [config.anthropicApiKey, config.githubToken, config.deepseekApiKey, config.geminiApiKey];

if (keys.every(key => !key)) {
  throw new Error('No API key found. Please add ANTHROPIC_API_KEY, GITHUB_TOKEN, DEEPSEEK_API_KEY, or GEMINI_API_KEY to your .env file.');
}
