/** A legacy source file on the Altar. */
export interface GrimoireFile {
  id: string;
  name: string;
  content: string;
}

export type CurseType = "bug" | "vulnerability" | "dead_code" | "antipattern";

export type Severity = 1 | 2 | 3 | 4 | 5;

/** A detected problem in one file, with its suggested fix. */
export interface Curse {
  id: string;
  fileId: string;
  type: CurseType;
  severity: Severity;
  title: string;
  explanation: string;
  patch: {
    before: string;
    after: string;
  };
  exorcised?: boolean;
}

/** A directed import/require link between two files. */
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

/** Code Vitality Score, an integer from 0 to 100. */
export type VitalityScore = number;
