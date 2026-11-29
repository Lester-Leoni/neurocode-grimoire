import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import {
  MAX_FILES,
  MAX_FILE_BYTES,
  candidatesFromZip,
  isAcceptedFile,
  loadProjectFiles,
  type CandidateFile,
} from "./fileLoader";

function candidate(path: string, size = 100, text = "code"): CandidateFile {
  return { path, size, text: async () => text };
}

describe("isAcceptedFile", () => {
  it("accepts js, jsx, ts and tsx files", () => {
    for (const path of ["a.js", "src/b.jsx", "c.ts", "d/e.tsx"]) {
      expect(isAcceptedFile({ path, size: 10 })).toBe(true);
    }
  });

  it("rejects other extensions", () => {
    expect(isAcceptedFile({ path: "readme.md", size: 10 })).toBe(false);
    expect(isAcceptedFile({ path: "style.css", size: 10 })).toBe(false);
  });

  it("rejects node_modules, dist and .git folders at any depth", () => {
    expect(isAcceptedFile({ path: "app/node_modules/x/index.js", size: 10 })).toBe(false);
    expect(isAcceptedFile({ path: "dist/main.js", size: 10 })).toBe(false);
    expect(isAcceptedFile({ path: "proj/.git/hook.js", size: 10 })).toBe(false);
  });

  it("does not reject a file merely named like an ignored folder", () => {
    expect(isAcceptedFile({ path: "src/dist.js", size: 10 })).toBe(true);
  });

  it("rejects files over 20KB and accepts exactly 20KB", () => {
    expect(isAcceptedFile({ path: "a.js", size: MAX_FILE_BYTES })).toBe(true);
    expect(isAcceptedFile({ path: "a.js", size: MAX_FILE_BYTES + 1 })).toBe(false);
  });
});

describe("loadProjectFiles", () => {
  it("caps the result at 10 files and reports the skipped count", async () => {
    const many = Array.from({ length: 14 }, (_, i) => candidate(`f${i}.js`));
    let n = 0;
    const result = await loadProjectFiles(many, () => `id-${n++}`);
    expect(result.files).toHaveLength(MAX_FILES);
    expect(result.skipped).toBe(4);
  });

  it("reads content, normalizes paths and assigns ids", async () => {
    const result = await loadProjectFiles(
      [candidate("src\\a.js", 5, "var a;"), candidate("node_modules/z.js")],
      () => "id-1",
    );
    expect(result.files).toEqual([{ id: "id-1", name: "src/a.js", content: "var a;" }]);
    expect(result.skipped).toBe(1);
  });

  it("extracts JS/TS files from a zip archive while skipping ignored dirs and non-JS files", async () => {
    const zip = new JSZip();
    zip.file("src/app.ts", "export const ok = 1;");
    zip.file("node_modules/pkg/index.js", "ignored");
    zip.file("README.md", "ignored");
    const buffer = await zip.generateAsync({ type: "arraybuffer" });

    const candidates = await candidatesFromZip(buffer);
    const result = await loadProjectFiles(candidates, () => "zip-1");
    expect(result.files).toEqual([{ id: "zip-1", name: "src/app.ts", content: "export const ok = 1;" }]);
    expect(result.skipped).toBe(2);
  });
});
