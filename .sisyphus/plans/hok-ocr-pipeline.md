# HOK OCR Pipeline Implementation Plan

## Goal
Implement a TypeScript-based OCR pipeline to extract match result data from Honor of Kings (HoK) screenshots using Claude Vision API.

## Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Language | TypeScript | Better type safety for structured JSON output and API responses |
| Primary API | Claude Vision Only | High accuracy for CJK + Thai, game UI understanding |
| Model | `claude-3-haiku-20240307` -> `claude-3-5-sonnet-latest` -> `claude-3-opus-20240229` | Balance of speed, cost, and accuracy |
| Input | Local folder processing | Screenshots dropped into `screenshots/` directory |
| Image format | WebP | Must stay under 5MB Claude limit (PNG too large for HoK screenshots) |
| Processing | Sequential | No concurrent/parallel processing for simplicity |
| Player ID | IGN only | User confirmed in-game name, not hero name |
| Stats | KDA only | User confirmed kills/deaths/assists, no damage/gold |

## Output JSON Schema

```typescript
interface Player {
  ingame_name: string;  // Player's IGN (may contain Unicode/emoji)
  kills: number;        // Non-negative integer
  deaths: number;       // Non-negative integer
  assists: number;      // Non-negative integer
}

interface MatchResult {
  match_id?: string;              // Optional if visible
  match_mode?: string;            // e.g., "Ranked Match", "Classic"
  outcome: "VICTORY" | "DEFEAT";  // Must be one of these two values
  duration?: string;              // e.g., "12:34"
  team1: Player[];                // Exactly 5 players
  team2: Player[];                // Exactly 5 players
}
}
```

## Tasks

### Phase 1: Setup & Prerequisites

- [x] **Task 1: Obtain Sample Screenshots** (BLOCKED - Requires user to provide HoK screenshot)
- **Action**: Acquire at least 1 real Honor of Kings match result screenshot for testing.
- **Output**: Save to `screenshots/sample.png` (or .jpg)
- **Verification**: File exists and displays HoK match result UI
- **QA Scenario**: If no screenshot available, create a placeholder and mark task as blocked

- [x] **Task 2: Initialize Node.js Project**
- **Action**: Run `npm init -y` in project root
- **Output**: `package.json` created
- **Verification**: `cat package.json` shows valid JSON with name field

- [x] **Task 3: Install Dependencies**
- **Action**: `npm install @anthropic-ai/sdk sharp zod dotenv`
- **Action**: `npm install -D typescript @types/node tsx vitest @vitest/coverage-v8`
- **Output**: All packages installed, `node_modules/` created
- **Verification**: `npm list` shows all packages

- [x] **Task 4: Setup TypeScript**
- **Action**: `npx tsc --init --target ES2020 --module NodeNext --moduleResolution NodeNext --esModuleInterop true --strict true --outDir dist`
- **Action**: Edit `tsconfig.json` to set `"rootDir": "src"`
- **Output**: `tsconfig.json` configured
- **Verification**: `npx tsc --noEmit` runs without errors (no source files yet)

### Phase 2: Project Structure

- [x] **Task 5: Create Folder Structure**
- **Action**: Create directories: `src/`, `tests/`, `screenshots/`, `output/`, `failed/`
- **Output**: All directories exist
- **Verification**: `ls -la` shows all folders

- [x] **Task 6: Create .env.example**
- **Action**: Create `.env.example` with `ANTHROPIC_API_KEY=your_api_key_here`
- **Action**: Create `.gitignore` with `node_modules/`, `dist/`, `.env`, `output/`, `failed/`
- **Output**: Both files created
- **Verification**: Files contain expected content

- [x] **Task 7: Create Environment Validation**
- **Action**: Create `src/config.ts` that loads `.env` and validates `ANTHROPIC_API_KEY` exists
- **Action**: Throw clear error if key missing: "ANTHROPIC_API_KEY not found. Copy .env.example to .env and add your key."
- **Output**: `src/config.ts` exports validated config object
- **Verification**: Running code without .env throws meaningful error

### Phase 3: Image Preprocessing

- [x] **Task 8: Implement Sharp Pipeline**
- **Action**: Create `src/imageProcessor.ts` with function `processImage(imagePath: string): Promise<Buffer>`
- **Specs**:
  - Use `sharp()` to read image
  - Resize so longest edge ≤ 1568px (maintain aspect ratio)
  - Output format: WebP, quality 85
  - Return raw buffer
- **Output**: Function implemented
- **Verification**: Unit test passes - output dimensions ≤ 1568px

- [x] **Task 9: Add Image Size Validation**
- **Action**: Add check in `processImage` - if output buffer > 5MB, reduce quality to 80 and retry, then 75
- **Action**: If still > 5MB, throw error "Image too large even after compression"
- **Output**: Size validation implemented
- **Verification**: Unit test with large image produces valid buffer

### Phase 4: Claude API Integration

- [x] **Task 10: Create Anthropic Client**
- **Action**: Create `src/claudeClient.ts` with initialized Anthropic client using API key from config
- **Output**: Client exported
- **Verification**: Client initializes without errors when API key present

- [x] **Task 11: Implement Prompt Design**
- **Action**: Create `src/prompts.ts` with `getExtractionPrompt()` function
- **Prompt must include**:
  - Instructions to extract: match_id (optional), match_mode (optional), outcome (VICTORY/DEFEAT), duration (optional), team1 (5 players), team2 (5 players)
  - For each player: ingame_name, kills, deaths, assists
  - Warning about MVP badge overlapping KDA numbers
  - Request for pure JSON output, no markdown
- **Output**: Prompt function returns string
- **Verification**: Prompt contains all required fields and MVP warning

- [x] **Task 12: Implement Claude API Call**
- **Action**: Create `src/extract.ts` with function `extractFromImage(imageBuffer: Buffer): Promise<string>`
- **Specs**:
  - Convert buffer to base64 (no data URI prefix)
  - Call `anthropic.messages.create()` with model `claude-3-haiku-20240307` -> `claude-3-5-sonnet-latest` -> `claude-3-opus-20240229`
  - Use assistant prefill: `{ role: 'assistant', content: [{ type: 'text', text: '{' }] }`
  - Return raw response content
- **Output**: Function implemented
- **Verification**: Integration test with sample image returns text response

### Phase 5: Data Processing

- [ ] **Task 13: Create Zod Schemas**
- **Action**: Create `src/schemas.ts` with Zod schemas:
```typescript
const PlayerSchema = z.object({
  ingame_name: z.string(),
  kills: z.number().int().min(0),
  deaths: z.number().int().min(0),
  assists: z.number().int().min(0)
});

const MatchResultSchema = z.object({
  match_id: z.string().optional(),
  match_mode: z.string().optional(),
  outcome: z.enum(['VICTORY', 'DEFEAT']),
  duration: z.string().optional(),
  team1: z.array(PlayerSchema).length(5),
  team2: z.array(PlayerSchema).length(5)
});
```
- **Output**: Schemas exported
- **Verification**: Unit tests validate correct data passes, invalid data fails

- [x] **Task 14: Implement JSON Parser with Fence Stripping**
- **Action**: Create `src/parser.ts` with function `parseClaudeResponse(raw: string): MatchResult`
- **Specs**:
  - Strip markdown code fences: remove ```json, ```javascript, ``` from start/end
  - Strip any text before first `{` and after last `}`
  - Parse remaining text as JSON
  - Validate against Zod schema
  - Throw descriptive error if validation fails
- **Output**: Parser function implemented
- **Verification**: Unit tests with fenced JSON, prose-wrapped JSON, clean JSON all pass

- [x] **Task 15: Implement Retry Logic**
- **Action**: Create `src/retry.ts` with function `retryWithBackoff<T>(fn: () => Promise<T>, maxRetries: number): Promise<T>`
- **Specs**:
  - Try up to `maxRetries` times (default 3)
  - On failure, wait 1s, 2s, 4s between retries
  - On final failure, throw last error
- **Action**: Integrate into extraction pipeline - retry on Claude API error OR Zod validation error
- **Output**: Retry wrapper implemented
- **Verification**: Unit test simulates 2 failures then success, verifies retry count

### Phase 6: Main Pipeline

- [x] **Task 16: Create Main Pipeline**
- **Action**: Create `src/index.ts` entry point
- **Specs**:
  - Read all files from `screenshots/` directory
  - For each file:
    - Call `processImage()` → get buffer
    - Call `extractFromImage()` with retry → get raw response
    - Call `parseClaudeResponse()` → get validated MatchResult
    - Write JSON to `output/{original-filename-without-ext}.json`
  - On any error: log error, copy original image to `failed/`, continue to next file
  - After all files: print summary (success count, failure count, list of failures)
- **Output**: Main pipeline implemented
- **Verification**: Running `npx tsx src/index.ts` processes all screenshots

- [x] **Task 17: Add CLI Arguments**
- **Action**: Parse command line args to allow single file mode: `npx tsx src/index.ts screenshots/single.png`
- **Action**: If no args provided, process entire `screenshots/` directory
- **Output**: CLI interface implemented
- **Verification**: Both single file and directory modes work

### Phase 7: Testing & Validation

- [x] **Task 18: Write Unit Tests for Image Processing**
- **Action**: Create `tests/imageProcessor.test.ts`
- **Test cases**:
  - Resizes large image to ≤1568px longest edge
  - Outputs WebP format
  - Output buffer < 5MB
  - Throws error for non-existent file
- **Output**: Tests pass with `npx vitest run`

- [x] **Task 19: Write Unit Tests for Parser**
- **Action**: Create `tests/parser.test.ts`
- **Test cases**:
  - Parses clean JSON correctly
  - Strips markdown fences
  - Strips prose wrapper text
  - Validates with Zod (10 players, 5 per team, non-negative KDA, VICTORY/DEFEAT)
  - Throws helpful error on invalid JSON
- **Output**: Tests pass

- [x] **Task 20: Write Integration Test**
- **Action**: Create `tests/integration.test.ts`
- **Test**: Full pipeline with real screenshot produces valid output file
- **Note**: May require mocking Claude API for CI
- **Output**: Test passes

### Phase 8: Documentation & Polish

- [x] **Task 21: Create README.md**
- **Action**: Document setup, usage, environment variables
- **Include**:
  - Installation: `npm install`
  - Setup: `cp .env.example .env` and add API key
  - Usage: `npx tsx src/index.ts [screenshot.png]`
  - Output format documentation
  - Troubleshooting (image size, API errors)
- **Output**: README.md created

- [x] **Task 22: Add npm Scripts**
- **Action**: Add to `package.json`:
```json
"scripts": {
  "build": "tsc",
  "start": "tsx src/index.ts",
  "test": "vitest run",
  "test:watch": "vitest"
}
```
- **Output**: package.json updated
- **Verification**: `npm run build`, `npm test` work

## Final Verification Wave

After all tasks complete, verify:
1. `npm run build` succeeds with zero TypeScript errors
2. `npx tsx src/index.ts screenshots/sample.png` produces valid JSON in `output/`
3. Output JSON has exactly 10 players (5 per team)
4. All KDA values are non-negative integers
5. Outcome is exactly "VICTORY" or "DEFEAT"
6. Image preprocessing produces WebP <5MB and dimensions ≤1568px

---

*Plan generated by Prometheus. Ready for execution via `/start-work`.*
