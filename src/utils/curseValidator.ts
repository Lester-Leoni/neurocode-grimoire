import type { Curse, CurseType, Severity } from "../types/grimoire";

const CURSE_TYPES: readonly CurseType[] = [
  "bug",
  "vulnerability",
  "dead_code",
  "antipattern",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Strictly validates untrusted LLM/Worker output as Curse[] for one file.
 * Ids and fileId are assigned here, never trusted from the payload.
 * Throws an Error with a human-readable message on any schema violation.
 */
export function validateCurses(raw: unknown, fileId: string): Curse[] {
  if (!Array.isArray(raw)) {
    throw new Error("Expected an array of curses.");
  }
  return raw.map((item, index): Curse => {
    const where = `curse #${index + 1}`;
    if (!isRecord(item)) throw new Error(`${where} is not an object.`);
    const { type, severity, title, explanation, patch } = item;
    if (!CURSE_TYPES.includes(type as CurseType)) {
      throw new Error(`${where} has an invalid type.`);
    }
    if (
      typeof severity !== "number" ||
      !Number.isInteger(severity) ||
      severity < 1 ||
      severity > 5
    ) {
      throw new Error(`${where} has a severity outside 1..5.`);
    }
    if (!nonEmptyString(title)) throw new Error(`${where} has no title.`);
    if (!nonEmptyString(explanation)) {
      throw new Error(`${where} has no explanation.`);
    }
    if (
      !isRecord(patch) ||
      typeof patch.before !== "string" ||
      typeof patch.after !== "string"
    ) {
      throw new Error(`${where} has an invalid patch.`);
    }
    return {
      id: `${fileId}-curse-${index + 1}`,
      fileId,
      type: type as CurseType,
      severity: severity as Severity,
      title,
      explanation,
      patch: { before: patch.before, after: patch.after },
    };
  });
}
