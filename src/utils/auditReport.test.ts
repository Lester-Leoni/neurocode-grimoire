import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import type { Curse, GrimoireFile } from "../types/grimoire";
import { buildAuditReport, buildSpecZip } from "./specExporter";

const files: GrimoireFile[] = [{ id: "f1", name: "a.js", content: "var x = 1;" }];
const curses: Curse[] = [
  {
    id: "c1",
    fileId: "f1",
    type: "bug",
    severity: 4,
    title: "Off by one",
    explanation: "e",
    patch: { before: "var x = 1;", after: "const x = 1;" },
    exorcised: true,
  },
  {
    id: "c2",
    fileId: "f1",
    type: "vulnerability",
    severity: 5,
    title: "eval call",
    explanation: "e",
    patch: { before: "a", after: "b" },
  },
];

describe("buildAuditReport", () => {
  it("lists category counts and per-file status", () => {
    const report = buildAuditReport(files, curses);
    expect(report).toContain("| Bugs | 1 | 0 |");
    expect(report).toContain("| Vulnerabilities | 1 | 1 |");
    expect(report).toContain("| Dead Code | 0 | 0 |");
    expect(report).toContain("- [exorcised] Off by one");
    expect(report).toContain("- [open] eval call");
  });
});

describe("buildSpecZip", () => {
  it("includes AUDIT_REPORT.md alongside the specs", async () => {
    const zip = await JSZip.loadAsync(await buildSpecZip(files, curses));
    expect(zip.file("AUDIT_REPORT.md")).not.toBeNull();
    expect(zip.file(".kiro/specs/resurrection/tasks.md")).not.toBeNull();
  });
});
