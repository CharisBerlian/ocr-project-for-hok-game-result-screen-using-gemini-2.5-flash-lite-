import { MatchResultSchema, MatchResult } from './schemas';

/**
 * Parses a raw LLM response, stripping markdown fences and extracting
 * the JSON object before validating it against the MatchResultSchema.
 *
 * @param raw - The raw string response from an LLM
 * @returns A validated MatchResult object
 * @throws Error if no JSON is found or if validation fails
 */
export function parseLLMResponse(raw: string): MatchResult {
  // Strip ALL markdown code fences (handles multiple fence pairs)
  const stripped = raw.replace(/```(?:json|javascript)?\s*/gi, '').replace(/```/g, '');

  // Find JSON boundaries to handle leading/trailing prose
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');

  if (start === -1 || end === -1 || start > end) {
    throw new Error('No valid JSON object found in response');
  }

  const jsonStr = stripped.slice(start, end + 1);
  const parsed = JSON.parse(jsonStr) as unknown;

  // Validate with Zod
  return MatchResultSchema.parse(parsed);
}
