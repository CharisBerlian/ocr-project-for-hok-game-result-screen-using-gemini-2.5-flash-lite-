import { z } from 'zod';

export const PlayerSchema = z.object({
  ign: z.string(),
  k: z.number().int().min(0),
  d: z.number().int().min(0),
  a: z.number().int().min(0)
});

export const MatchResultSchema = z.object({
  o: z.enum(['VICTORY', 'DEFEAT']),
  a: z.array(PlayerSchema).min(1).max(5),
  b: z.array(PlayerSchema).min(1).max(5)
});

export type Player = z.infer<typeof PlayerSchema>;
export type MatchResult = z.infer<typeof MatchResultSchema>;
