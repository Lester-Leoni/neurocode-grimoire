import type { GraphEdge, GrimoireFile } from "../types/grimoire";

/**
 * Matches `import ... from "x"`, side-effect `import "x"`, and `require("x")`.
 * Simple regex only (no AST), per the frozen MVP scope.
 */
const IMPORT_PATTERN =
  /\bimport\s+(?:[^'"();]*?\s+from\s+)?["']([^"']+)["']|\brequire\s*\(\s*["']([^"']+)["']\s*\)/g;

/** Extensions and index files tried when resolving an extensionless specifier. */
const RESOLVE_SUFFIXES = [
  "",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  "/index.js",
  "/index.ts",
];

/** Normalizes a path to forward slashes with no leading "./" or empty segments. */
function normalizePath(path: string): string {
  const parts: string[] = [];
  for (const segment of path.replace(/\\/g, "/").split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      parts.pop();
    } else {
      parts.push(segment);
    }
  }
  return parts.join("/");
}

/** Returns every relative import specifier written in a file's source. */
export function extractRelativeSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  for (const match of source.matchAll(IMPORT_PATTERN)) {
    const specifier = match[1] ?? match[2];
    if (specifier && (specifier.startsWith("./") || specifier.startsWith("../"))) {
      specifiers.push(specifier);
    }
  }
  return specifiers;
}

/**
 * Builds directed edges from each importing file to the file it imports.
 * Bare package names are ignored. Unresolved relative imports are ignored.
 * Edges are deduplicated and self-imports are skipped.
 */
export function buildImportEdges(files: readonly GrimoireFile[]): GraphEdge[] {
  const fileByPath = new Map<string, GrimoireFile>();
  for (const file of files) {
    fileByPath.set(normalizePath(file.name), file);
  }

  const edges: GraphEdge[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    const fromPath = normalizePath(file.name);
    const fromDir = fromPath.includes("/")
      ? fromPath.slice(0, fromPath.lastIndexOf("/"))
      : "";

    for (const specifier of extractRelativeSpecifiers(file.content)) {
      const base = normalizePath(
        fromDir ? `${fromDir}/${specifier}` : specifier,
      );
      const target = RESOLVE_SUFFIXES.map((suffix) =>
        fileByPath.get(base + suffix),
      ).find((candidate): candidate is GrimoireFile => candidate !== undefined);

      if (!target || target.id === file.id) continue;

      const id = `${file.id}->${target.id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      edges.push({ id, source: file.id, target: target.id });
    }
  }

  return edges;
}
