import { describe, expect, it } from "vitest";
import type { Curse, Severity } from "../types/grimoire";
import { VITALITY_WEIGHT, calculateVitality } from "./vitality";

function curse(severity: Severity, exorcised = false): Curse {
  return {
    id: `c-${severity}-${exorcised}`,
    fileId: "f",
    type: "bug",
    severity,
    title: "t",
    explanation: "e",
    patch: { before: "a", after: "b" },
    exorcised,
  };
}

describe("calculateVitality", () => {
  it("returns 100 when there are no curses", () => {
    expect(calculateVitality([])).toBe(100);
  });

  it("subtracts severity times the weight for each active curse", () => {
    expect(calculateVitality([curse(3)])).toBe(100 - 3 * VITALITY_WEIGHT);
    expect(calculateVitality([curse(2), curse(5)])).toBe(
      100 - (2 + 5) * VITALITY_WEIGHT,
    );
  });

  it("ignores exorcised curses", () => {
    expect(calculateVitality([curse(5, true), curse(1)])).toBe(
      100 - 1 * VITALITY_WEIGHT,
    );
  });

  it("returns 100 when every curse is exorcised", () => {
    expect(calculateVitality([curse(4, true), curse(5, true)])).toBe(100);
  });

  it("clamps the score at 0 and never goes negative", () => {
    const many = Array.from({ length: 20 }, () => curse(5));
    expect(calculateVitality(many)).toBe(0);
  });

  it("always returns an integer between 0 and 100", () => {
    const score = calculateVitality([curse(1), curse(2), curse(4)]);
    expect(Number.isInteger(score)).toBe(true);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
