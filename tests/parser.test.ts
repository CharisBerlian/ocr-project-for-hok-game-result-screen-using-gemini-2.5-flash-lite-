import { describe, it, expect } from 'vitest';
import { parseLLMResponse } from '../src/parser';
import { MatchResult } from '../src/schemas';

describe('parser', () => {
  const validMatch: MatchResult = {
    o: 'VICTORY',
    a: Array(5).fill(null).map((_, i) => ({
      ign: `T1P${i}`,
      k: 5,
      d: 2,
      a: 10
    })),
    b: Array(5).fill(null).map((_, i) => ({
      ign: `T2P${i}`,
      k: 2,
      d: 5,
      a: 5
    }))
  };

  const validJsonStr = JSON.stringify(validMatch);

  it('parses clean JSON correctly', () => {
    const result = parseLLMResponse(validJsonStr);
    expect(result).toEqual(validMatch);
  });

  it('strips markdown fences (```json, ```javascript, ```)', () => {
    const cases = [
      `\`\`\`json\n${validJsonStr}\n\`\`\``,
      `\`\`\`javascript\n${validJsonStr}\n\`\`\``,
      `\`\`\`\n${validJsonStr}\n\`\`\``
    ];

    cases.forEach(input => {
      const result = parseLLMResponse(input);
      expect(result).toEqual(validMatch);
    });
  });

  it('strips prose wrapper text', () => {
    const input = `Here is the parsed data:\n\n\`\`\`json\n${validJsonStr}\n\`\`\`\n\nI hope this helps!`;
    const result = parseLLMResponse(input);
    expect(result).toEqual(validMatch);
  });

  it('handles multiple code fences in response', () => {
    // Extra opening fence fragments should be stripped before JSON is located
    const input = `\`\`\`\nsome preamble\n\`\`\`\n\`\`\`json\n${validJsonStr}\n\`\`\``;
    const result = parseLLMResponse(input);
    expect(result).toEqual(validMatch);
  });

  it('validates with Zod (non-negative KDA, VICTORY/DEFEAT)', () => {
    // Test invalid outcome
    const invalidOutcome = { ...validMatch, o: 'INVALID' };
    expect(() => parseLLMResponse(JSON.stringify(invalidOutcome))).toThrow();

    // Test negative kills
    const negativeKills = JSON.parse(validJsonStr) as typeof validMatch;
    negativeKills.a[0]!.k = -1;
    expect(() => parseLLMResponse(JSON.stringify(negativeKills))).toThrow();
  });

  it('accepts partial teams (1-5 players per side)', () => {
    // A 4-player team should now pass schema (min:1, max:5)
    const partialMatch = { ...validMatch, a: validMatch.a.slice(0, 4) };
    expect(() => parseLLMResponse(JSON.stringify(partialMatch))).not.toThrow();
  });

  it('throws helpful error on invalid JSON', () => {
    const invalidJson = '{"o": "VICTORY", "a": [}';
    expect(() => parseLLMResponse(invalidJson)).toThrow(/Unexpected token|JSON/);

    const noJson = 'Just some text without any braces';
    expect(() => parseLLMResponse(noJson)).toThrow('No valid JSON object found in response');
  });

  it('throws on empty string input', () => {
    expect(() => parseLLMResponse('')).toThrow('No valid JSON object found in response');
  });
});
