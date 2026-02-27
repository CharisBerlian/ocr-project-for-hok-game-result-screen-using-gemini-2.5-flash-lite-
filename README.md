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
