import { describe, expect, it } from "vitest";
import { validateCurses } from "./curseValidator";

function validItem(overrides: Record<string, unknown> = {}) {
  return {
    type: "bug",
    severity: 3,
    title: "Off-by-one in loop",
    explanation: "The loop skips the last element.",
    patch: { before: "i < n - 1", after: "i < n" },
    ...overrides,
  };
}

describe("validateCurses", () => {
  it("maps a valid payload to curses with generated ids and the given fileId", () => {
    const [first, second] = validateCurses(
      [validItem(), validItem({ type: "vulnerability", severity: 5 })],
      "auth",
    );
    expect(first).toEqual({
      id: "auth-curse-1",
      fileId: "auth",
      type: "bug",
      severity: 3,
      title: "Off-by-one in loop",
      explanation: "The loop skips the last element.",
      patch: { before: "i < n - 1", after: "i < n" },
    });
    expect(second.id).toBe("auth-curse-2");
    expect(second.type).toBe("vulnerability");
  });

  it("ignores ids and fileIds supplied by the payload", () => {
    const [curse] = validateCurses(
      [validItem({ id: "forged", fileId: "other" })],
      "cart",
    );
    expect(curse.id).toBe("cart-curse-1");
    expect(curse.fileId).toBe("cart");
  });

  it("accepts an empty array", () => {
    expect(validateCurses([], "utils")).toEqual([]);
  });

  it("rejects a non-array payload", () => {
    expect(() => validateCurses({ curses: [] }, "f")).toThrow(
      "Expected an array of curses.",
    );
    expect(() => validateCurses(null, "f")).toThrow();
  });

  it("rejects an item that is not an object", () => {
    expect(() => validateCurses(["bug"], "f")).toThrow(
      "curse #1 is not an object.",
    );
  });

  it("rejects an unknown curse type", () => {
    expect(() => validateCurses([validItem({ type: "typo" })], "f")).toThrow(
      "curse #1 has an invalid type.",
    );
  });

  it.each([0, 6, 2.5, "3", null])(
    "rejects severity %s",
    (severity) => {
      expect(() => validateCurses([validItem({ severity })], "f")).toThrow(
        "severity outside 1..5",
      );
    },
  );

  it("rejects a blank title or explanation", () => {
    expect(() => validateCurses([validItem({ title: "   " })], "f")).toThrow(
      "has no title.",
    );
    expect(() => validateCurses([validItem({ explanation: "" })], "f")).toThrow(
      "has no explanation.",
    );
  });

  it("rejects a patch with missing or non-string fields", () => {
    expect(() => validateCurses([validItem({ patch: null })], "f")).toThrow(
      "invalid patch.",
    );
    expect(() =>
      validateCurses([validItem({ patch: { before: "a" } })], "f"),
    ).toThrow("invalid patch.");
  });

  it("reports the index of the first invalid curse", () => {
    expect(() =>
      validateCurses([validItem(), validItem({ severity: 9 })], "f"),
    ).toThrow("curse #2");
  });
});
