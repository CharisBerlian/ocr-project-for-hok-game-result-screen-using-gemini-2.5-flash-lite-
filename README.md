# Honor of Kings (HoK) OCR Pipeline

Extracts match statistics from Honor of Kings match result screenshots using Claude Vision API.

## Features
- Automatic image preprocessing (resize to ≤1568px, WebP compression)
- Claude Vision API integration with assistant prefill for reliable JSON
- Robust JSON parsing and Zod validation
- Exponential backoff retry logic
- Batch processing or single file mode

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Variables**
   Copy `.env.example` to `.env` and add your Anthropic API key:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```
   ANTHROPIC_API_KEY=your_sk_key_here
   ```

## Usage

### Batch Processing
Drop your screenshots into the `screenshots/` directory and run:
```bash
npm start
```

### Single File Processing
Pass the file path as an argument:
```bash
npx tsx src/index.ts screenshots/match_result.png
```

## Output
Validated JSON results are saved to the `output/` directory.
Failed processing attempts are logged, and original images are copied to the `failed/` directory.

## Testing
Run the test suite:
```bash
npm test
```

## Development
Run TypeScript compilation check:
```bash
npm run build
```

## Cost 💰

This project uses **Google Gemini 2.5 Flash-Lite** for cost-effective OCR:

| Metric | Value |
|--------|-------|
| **Input** | $0.075 per 1M tokens |
| **Output** | $0.30 per 1M tokens |
| **Cost per request** | ~$0.00011 (0.011 cents) |
| **Cost for 1,000 requests** | **~$0.11** |

### Comparison with other models:

| Model | Cost per 1K requests |
|-------|---------------------|
| **Gemini 2.5 Flash-Lite** ✅ | **$0.11** |
| Claude 3.5 Haiku | ~$2.50 |
| Claude 3.5 Sonnet | ~$15.00 |
| Claude 3.5 Opus | ~$75.00 |

**Gemini is ~15x cheaper than Haiku and ~90x cheaper than Sonnet!**

### Token Optimization

The output format uses ultra-compact field names to minimize token usage:

```json
{
  "o": "VICTORY",           // outcome
  "a": [                    // team1
    { "ign": "Player1", "k": 5, "d": 2, "a": 10 }  // ingame_name, kills, deaths, assists
  ],
  "b": [                    // team2
    { "ign": "Player2", "k": 3, "d": 1, "a": 5 }
  ]
}
```

This compact format saves **~58% on tokens** compared to verbose field names.
