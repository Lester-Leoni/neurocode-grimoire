import { describe, expect, it } from "vitest";
import type { Curse, CurseType } from "../types/grimoire";
import { countByType } from "./threatBreakdown";

function curse(type: CurseType, id: string): Curse {
  return {
    id,
    fileId: "f",
    type,
    severity: 3,
    title: "t",
    explanation: "e",
    patch: { before: "a", after: "b" },
  };
}

describe("countByType", () => {
  it("returns zero for every category when there are no curses", () => {
    expect(countByType([])).toEqual({
      bug: 0,
      vulnerability: 0,
      dead_code: 0,
      antipattern: 0,
    });
  });

  it("counts each category", () => {
    const counts = countByType([
      curse("bug", "1"),
      curse("bug", "2"),
      curse("vulnerability", "3"),
      curse("antipattern", "4"),
    ]);
    expect(counts).toEqual({ bug: 2, vulnerability: 1, dead_code: 0, antipattern: 1 });
  });
});
