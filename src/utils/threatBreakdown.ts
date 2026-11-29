import type { Curse, CurseType } from "../types/grimoire";

export const CURSE_TYPE_ORDER: readonly CurseType[] = [
  "bug",
  "vulnerability",
  "dead_code",
  "antipattern",
];

/** Plural display labels used in the breakdown and the audit report. */
export const CURSE_TYPE_PLURAL: Record<CurseType, string> = {
  bug: "Bugs",
  vulnerability: "Vulnerabilities",
  dead_code: "Dead Code",
  antipattern: "Antipatterns",
};

/** Counts curses per category. Every category is present, with 0 when empty. */
export function countByType(curses: readonly Curse[]): Record<CurseType, number> {
  const counts: Record<CurseType, number> = {
    bug: 0,
    vulnerability: 0,
    dead_code: 0,
    antipattern: 0,
  };
  for (const curse of curses) counts[curse.type] += 1;
  return counts;
}
