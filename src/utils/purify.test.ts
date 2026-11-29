import { describe, expect, it } from "vitest";
import type { Curse } from "../types/grimoire";
import { applyExorcisedPatches } from "./purify";

function curse(
  before: string,
  after: string,
  exorcised: boolean,
): Curse {
  return {
    id: `${before}->${after}`,
    fileId: "f",
    type: "bug",
    severity: 2,
    title: "t",
    explanation: "e",
    patch: { before, after },
    exorcised,
  };
}

describe("applyExorcisedPatches", () => {
  const source = "const total = a - b;\nconst tax = total * 0.2;\n";

  it("returns the content unchanged when no curses are given", () => {
    expect(applyExorcisedPatches(source, [])).toBe(source);
  });

  it("applies the patch of an exorcised curse", () => {
    const result = applyExorcisedPatches(source, [
      curse("a - b", "a + b", true),
    ]);
    expect(result).toBe("const total = a + b;\nconst tax = total * 0.2;\n");
  });

  it("leaves the content unchanged when the curse is not exorcised", () => {
    expect(applyExorcisedPatches(source, [curse("a - b", "a + b", false)])).toBe(
      source,
    );
  });

  it("replaces only the first occurrence of the before text", () => {
    const text = "x = 1;\nx = 1;\n";
    const result = applyExorcisedPatches(text, [curse("x = 1;", "x = 2;", true)]);
    expect(result).toBe("x = 2;\nx = 1;\n");
  });

  it("skips a patch whose before text is not in the file", () => {
    expect(
      applyExorcisedPatches(source, [curse("missing()", "present()", true)]),
    ).toBe(source);
  });

  it("skips a patch with an empty before text instead of inserting at the start", () => {
    expect(applyExorcisedPatches(source, [curse("", "// header", true)])).toBe(
      source,
    );
  });

  it("applies several exorcised patches in the order given", () => {
    const result = applyExorcisedPatches(source, [
      curse("a - b", "a + b", true),
      curse("total * 0.2", "total * 0.25", true),
      curse("never here", "x", true),
    ]);
    expect(result).toBe("const total = a + b;\nconst tax = total * 0.25;\n");
  });

  it("can delete code when the after text is empty", () => {
    const result = applyExorcisedPatches(source, [
      curse("const tax = total * 0.2;\n", "", true),
    ]);
    expect(result).toBe("const total = a - b;\n");
  });

  it("does not mutate the input content or curses", () => {
    const curses = [curse("a - b", "a + b", true)];
    const snapshot = JSON.stringify(curses);
    applyExorcisedPatches(source, curses);
    expect(JSON.stringify(curses)).toBe(snapshot);
    expect(source).toBe("const total = a - b;\nconst tax = total * 0.2;\n");
  });
});
