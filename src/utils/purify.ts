import type { Curse } from "../types/grimoire";

/**
 * Applies every exorcised curse's patch (before -> after) to the file content.
 * A patch whose `before` text is not found verbatim is skipped, so the result never corrupts the file.
 */
export function applyExorcisedPatches(content: string, curses: readonly Curse[]): string {
  let result = content;
  for (const curse of curses) {
    if (!curse.exorcised) continue;
    const { before, after } = curse.patch;
    if (before === "") continue;
    const index = result.indexOf(before);
    if (index === -1) continue;
    result = result.slice(0, index) + after + result.slice(index + before.length);
  }
  return result;
}
