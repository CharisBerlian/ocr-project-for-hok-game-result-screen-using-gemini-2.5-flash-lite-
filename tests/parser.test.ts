import { describe, it, expect } from 'vitest';
import { parseClaudeResponse } from '../src/parser';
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
    const result = parseClaudeResponse(validJsonStr);
    expect(result).toEqual(validMatch);
  });

  it('strips markdown fences (```json, ```javascript, ```)', () => {
    const cases = [
      `\`\`\`json\n${validJsonStr}\n\`\`\``,
      `\`\`\`javascript\n${validJsonStr}\n\`\`\``,
      `\`\`\`\n${validJsonStr}\n\`\`\``
    ];

    cases.forEach(input => {
      const result = parseClaudeResponse(input);
      expect(result).toEqual(validMatch);
    });
  });

  it('strips prose wrapper text', () => {
    const input = `Here is the parsed data:\n\n\`\`\`json\n${validJsonStr}\n\`\`\`\n\nI hope this helps!`;
    const result = parseClaudeResponse(input);
    expect(result).toEqual(validMatch);
  });

  it('validates with Zod (10 players, 5 per team, non-negative KDA, VICTORY/DEFEAT)', () => {
    // Test invalid outcome
    const invalidOutcome = { ...validMatch, o: 'INVALID' };
    expect(() => parseClaudeResponse(JSON.stringify(invalidOutcome))).toThrow();

    // Test wrong number of players in team a
    const wrongTeamSize = { ...validMatch, a: validMatch.a.slice(0, 4) };
    expect(() => parseClaudeResponse(JSON.stringify(wrongTeamSize))).toThrow();

    // Test negative kills
    const negativeKills = JSON.parse(validJsonStr);
    negativeKills.a[0].k = -1;
    expect(() => parseClaudeResponse(JSON.stringify(negativeKills))).toThrow();
  });

  it('throws helpful error on invalid JSON', () => {
    const invalidJson = '{"o": "VICTORY", "a": [}';
    expect(() => parseClaudeResponse(invalidJson)).toThrow(/Unexpected token/);
    
    const noJson = 'Just some text without any braces';
    expect(() => parseClaudeResponse(noJson)).toThrow('No valid JSON object found in response');
  });
});
