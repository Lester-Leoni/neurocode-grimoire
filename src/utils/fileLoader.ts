import type { GrimoireFile } from "../types/grimoire";

export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 20 * 1024;

const ALLOWED_EXTENSIONS = [".js", ".jsx", ".ts", ".tsx"];
const IGNORED_DIRS = new Set(["node_modules", "dist", ".git"]);

/** A candidate file: its relative path, size, and a way to read its text. */
export interface CandidateFile {
  path: string;
  size: number;
  text: () => Promise<string>;
}

export interface LoadResult {
  files: GrimoireFile[];
  /** Candidates skipped because of type, folder, size, or the file cap. */
  skipped: number;
}

/** True when any directory segment of the path is node_modules, dist, or .git. */
export function isIgnoredPath(path: string): boolean {
  const segments = path.replace(/\\/g, "/").split("/");
  return segments.slice(0, -1).some((segment) => IGNORED_DIRS.has(segment));
}

export function isAcceptedFile(candidate: Pick<CandidateFile, "path" | "size">): boolean {
  const lower = candidate.path.toLowerCase();
  return (
    ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext)) &&
    !isIgnoredPath(candidate.path) &&
    candidate.size <= MAX_FILE_BYTES
  );
}

/** Filters candidates by the Altar rules, caps at MAX_FILES, and reads their text. */
export async function loadProjectFiles(
  candidates: readonly CandidateFile[],
  createId: () => string,
): Promise<LoadResult> {
  const accepted = candidates.filter(isAcceptedFile).slice(0, MAX_FILES);
  const files = await Promise.all(
    accepted.map(async (candidate) => ({
      id: createId(),
      name: candidate.path.replace(/\\/g, "/").replace(/^\/+/, ""),
      content: await candidate.text(),
    })),
  );
  return { files, skipped: candidates.length - files.length };
}

/** Wraps a browser File (from an <input>) as a candidate, using webkitRelativePath when set. */
export function fromBrowserFile(file: File): CandidateFile {
  return {
    path: file.webkitRelativePath || file.name,
    size: file.size,
    text: () => file.text(),
  };
}

// Minimal typings for the non-standard FileSystemEntry API used by folder drops.
interface FsEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (ok: (file: File) => void, fail: (error: unknown) => void) => void;
  createReader?: () => {
    readEntries: (ok: (entries: FsEntry[]) => void, fail: (error: unknown) => void) => void;
  };
}

async function walkEntry(entry: FsEntry, out: CandidateFile[]): Promise<void> {
  if (out.length >= MAX_FILES * 20) return; // hard stop for huge drops
  if (entry.isFile && entry.file) {
    const file = await new Promise<File>((ok, fail) => entry.file!(ok, fail));
    out.push({
      path: entry.fullPath.replace(/^\/+/, ""),
      size: file.size,
      text: () => file.text(),
    });
    return;
  }
  if (entry.isDirectory && entry.createReader && !IGNORED_DIRS.has(entry.name)) {
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise<FsEntry[]>((ok, fail) => reader.readEntries(ok, fail));
      if (batch.length === 0) break;
      for (const child of batch) await walkEntry(child, out);
    }
  }
}

/** Collects candidates from a drop, descending into dropped folders. */
export async function candidatesFromDrop(dataTransfer: DataTransfer): Promise<CandidateFile[]> {
  const out: CandidateFile[] = [];
  const entries: FsEntry[] = [];
  for (const item of Array.from(dataTransfer.items ?? [])) {
    const entry = (item as DataTransferItem & {
      webkitGetAsEntry?: () => FsEntry | null;
    }).webkitGetAsEntry?.();
    if (entry) entries.push(entry);
  }
  if (entries.length === 0) {
    return Array.from(dataTransfer.files).map(fromBrowserFile);
  }
  for (const entry of entries) await walkEntry(entry, out);
  return out;
}
