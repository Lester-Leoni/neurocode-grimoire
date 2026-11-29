import type { Curse, VitalityScore } from "../types/grimoire";

/** Points removed from the score per severity level of an active curse. */
export const VITALITY_WEIGHT = 4;

/**
 * Code Vitality Score: max(0, 100 - sum(severity * VITALITY_WEIGHT)) over
 * curses that are not yet exorcised. Result is an integer in [0, 100].
 */
export function calculateVitality(curses: readonly Curse[]): VitalityScore {
  const penalty = curses.reduce(
    (sum, curse) =>
      curse.exorcised ? sum : sum + curse.severity * VITALITY_WEIGHT,
    0,
  );
  return Math.max(0, Math.min(100, 100 - penalty));
}
