import { useEffect, useState } from "react";
import type { Curse, CurseType, GrimoireFile, Severity } from "../types/grimoire";
import { applyExorcisedPatches } from "../utils/purify";
import { ThreatBreakdown } from "./ThreatBreakdown";

const TYPE_LABEL: Record<CurseType, string> = {
  bug: "Bug",
  vulnerability: "Vulnerability",
  dead_code: "Dead code",
  antipattern: "Antipattern",
};

interface ExorcismPanelProps {
  /** Selected file on the Haunted Graph, or null when none is selected. */
  file: GrimoireFile | null;
  /** Every curse belonging to the selected file, including exorcised ones. */
  curses: readonly Curse[];
  /** Id of the curse whose purification ritual is running, if any. */
  purifyingId: string | null;
  onExorcise: (curseId: string) => void;
}

function severityClass(severity: Severity): string {
  if (severity >= 4) return "text-crimson";
  if (severity >= 2) return "text-ember";
  return "text-ash";
}

/** Shows removed and added lines with a leading sign, one block per side. */
function DiffBlock({
  label,
  code,
  sign,
  tone,
  struck,
}: {
  label: string;
  code: string;
  sign: "-" | "+";
  tone: string;
  struck: boolean;
}) {
  const lines = code === "" ? ["(removed)"] : code.split("\n");
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs uppercase tracking-wide text-ash">{label}</span>
      <pre
        className={`rounded border border-altar bg-void p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words ${tone} ${struck ? "line-through opacity-60" : ""}`}
      >
        {lines.map((line, index) => (
          <div key={index} className="whitespace-pre-wrap break-words">
            <span className="select-none">{sign} </span>
            {line}
          </div>
        ))}
      </pre>
    </div>
  );
}

/** Curse inspector: lists the selected file's curses with diffs and the Exorcise button. */
export function ExorcismPanel({
  file,
  curses,
  purifyingId,
  onExorcise,
}: ExorcismPanelProps) {
  const [tab, setTab] = useState<"curses" | "purified">("curses");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  if (!file) {
    return (
      <aside className="flex flex-col gap-2 p-6">
        <h2 className="font-grimoire text-xl text-parchment">Exorcism</h2>
        <p className="text-sm text-ash">
          Select a file on the Haunted Graph to see its curses.
        </p>
      </aside>
    );
  }

  const activeCount = curses.filter((curse) => !curse.exorcised).length;
  const purifiedCount = curses.length - activeCount;

  const purifiedCode = applyExorcisedPatches(file.content, curses);

  const copyPurified = () => {
    navigator.clipboard
      .writeText(purifiedCode)
      .then(() => setCopyState("copied"))
      .catch(() => setCopyState("failed"));
  };

  return (
    <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto p-6">
      <div>
        <h2 className="font-grimoire text-xl text-parchment">Exorcism</h2>
        <p className="font-mono text-sm text-ash">{file.name}</p>
        <p className="text-xs text-ash" aria-live="polite">
          {curses.length === 0
            ? "No curses in this file."
            : `${activeCount} active of ${curses.length} curse${curses.length === 1 ? "" : "s"}`}
        </p>
        {curses.length > 0 && (
          <div className="mt-2">
            <ThreatBreakdown curses={curses} />
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={copyPurified}
          disabled={purifiedCount === 0}
          className="rounded border border-emerald px-3 py-2 text-sm font-semibold text-emerald transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Copy Purified Code
        </button>
        <span role="status" className="text-xs text-ash">
          {copyState === "copied"
            ? "Copied to clipboard."
            : copyState === "failed"
              ? "Clipboard unavailable."
              : purifiedCount === 0
                ? "Exorcise a curse to enable."
                : `${purifiedCount} patch${purifiedCount === 1 ? "" : "es"} applied.`}
        </span>
      </div>

      <div role="tablist" aria-label="Exorcism view" className="flex gap-2 border-b border-altar">
        {(["curses", "purified"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition ${tab === id ? "border-violet text-parchment" : "border-transparent text-ash hover:text-parchment"}`}
          >
            {id === "curses" ? "Curses" : "Purified File"}
          </button>
        ))}
      </div>

      {tab === "purified" && (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ash">
            {purifiedCount === 0
              ? "No patches applied yet. Showing the original file."
              : `Full file with ${purifiedCount} exorcised patch${purifiedCount === 1 ? "" : "es"} applied.`}
          </span>
          <pre
            data-testid="purified-file"
            className="whitespace-pre-wrap break-words rounded border border-altar bg-void p-3 font-mono text-xs leading-relaxed text-parchment"
          >
            {purifiedCode}
          </pre>
        </div>
      )}

      <ul className={`flex flex-col gap-4 ${tab === "curses" ? "" : "hidden"}`}>
        {curses.map((curse) => {
          const purifying = curse.id === purifyingId;
          const purified = curse.exorcised === true;
          const anotherRunning = purifyingId !== null && !purifying;

          return (
            <li
              key={curse.id}
              className={`flex flex-col gap-3 rounded border bg-slate p-4 transition-opacity ${purifying ? "ritual-flash" : ""} ${purified ? "border-emerald/40 opacity-55" : "border-altar"}`}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded border border-violet px-2 py-0.5 uppercase tracking-wide text-violet">
                  {TYPE_LABEL[curse.type]}
                </span>
                <span className={`font-semibold ${severityClass(curse.severity)}`}>
                  Severity {curse.severity} / 5
                </span>
                {purified && (
                  <span className="ml-auto rounded border border-emerald/50 px-2 py-0.5 font-semibold text-emerald">
                    Purified ✓
                  </span>
                )}
              </div>

              <h3 className="text-base font-semibold text-parchment">
                {curse.title}
              </h3>
              <p className="text-sm leading-relaxed text-ash">
                {curse.explanation}
              </p>

              <DiffBlock
                label="Before"
                code={curse.patch.before}
                sign="-"
                tone="text-crimson"
                struck={purifying || purified}
              />
              <DiffBlock
                label="After"
                code={curse.patch.after}
                sign="+"
                tone="text-emerald"
                struck={false}
              />

              <div className="flex items-center justify-end gap-3">
                {purified && (
                  <span className="text-sm font-semibold text-emerald">
                    Purified
                  </span>
                )}
                {purifying && (
                  <span className="text-sm text-ash">Purifying...</span>
                )}
                {!purified && (
                  <button
                    type="button"
                    onClick={() => onExorcise(curse.id)}
                    disabled={purifying || anotherRunning}
                    className="rounded bg-violet px-4 py-2 text-sm font-semibold text-parchment transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Exorcise Curse
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
