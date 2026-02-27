import { MatchResultSchema, MatchResult } from './schemas';

/**
 * Parses a response from Claude, stripping markdown fences and extracting
 * the JSON object before validating it against the MatchResultSchema.
 * 
 * @param raw - The raw string response from Claude
 * @returns A validated MatchResult object
 * @throws Error if no JSON is found or if validation fails
 */
export function parseClaudeResponse(raw: string): MatchResult {
  // Strip markdown fences
  let cleaned = raw.replace(/^```(json|javascript)?\s*/im, '');
  cleaned = cleaned.replace(/```\s*$/im, '');
  
  // Find JSON boundaries to handle leading/trailing text
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  
  if (start === -1 || end === -1 || start > end) {
    throw new Error('No valid JSON object found in response');
  }
  
  const jsonStr = cleaned.slice(start, end + 1);
  const parsed = JSON.parse(jsonStr);
  
  // Validate with Zod
  return MatchResultSchema.parse(parsed);
}
