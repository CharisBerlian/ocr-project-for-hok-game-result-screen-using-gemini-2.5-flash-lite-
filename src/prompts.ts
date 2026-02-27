/**
 * Returns a minified extraction prompt for Gemini/Claude to save on token costs.
 * Ultra-compact format: ~70% reduction from original verbose format.
 */
export function getExtractionPrompt(): string {
  return `Extract HoK match stats to compact JSON.
Fields: o(VICTORY/DEFEAT), a(team1,5 players), b(team2,5 players).
Player: {ign, k, d, a}.
Note: MVP badges hide KDA; infer values.
Output: Pure JSON. No fences. No text.
Schema: {"o":"VICTORY","a":[{"ign":"","k":0,"d":0,"a":0}],"b":[]}`;
}
