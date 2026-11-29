import type { Curse } from "../types/grimoire";
import {
  CURSE_TYPE_ORDER,
  CURSE_TYPE_PLURAL,
  countByType,
} from "../utils/threatBreakdown";

/** Compact per-category curse count: Bugs / Vulnerabilities / Dead Code / Antipatterns. */
export function ThreatBreakdown({ curses }: { curses: readonly Curse[] }) {
  const counts = countByType(curses);
  return (
    <ul
      aria-label="Threat breakdown"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ash"
    >
      {CURSE_TYPE_ORDER.map((type) => (
        <li key={type}>
          {CURSE_TYPE_PLURAL[type]}{" "}
          <span className="font-semibold tabular-nums text-parchment">
            {counts[type]}
          </span>
        </li>
      ))}
    </ul>
  );
}
