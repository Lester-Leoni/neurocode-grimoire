import { useEffect, useMemo, useState } from "react";
import { AltarView } from "./components/AltarView";
import { ExorcismPanel } from "./components/ExorcismPanel";
import { ThreatBreakdown } from "./components/ThreatBreakdown";
import { HauntedGraph } from "./components/HauntedGraph";
import { HudBar, type GrimoireMode } from "./components/HudBar";
import { DEMO_CURSES, DEMO_FILES } from "./data/demoFixture";
import type { Curse, GrimoireFile } from "./types/grimoire";
import { buildImportEdges } from "./utils/importParser";
import { validateCurses } from "./utils/curseValidator";
import { downloadSpecZip } from "./utils/specExporter";
import { calculateVitality } from "./utils/vitality";
import { playRitualSound, setRitualSoundMuted } from "./utils/ritualSound";

/** Length of the purification ritual, matching the .ritual-flash animation. */
const RITUAL_MS = 500;

/** Worker endpoint; override with VITE_WORKER_URL when the Worker is on another origin. */
const DEFAULT_WORKER_URL = "https://neurocode-grimoire-worker.gozz-yanus.workers.dev";
const RAW_WORKER_URL = (import.meta.env.VITE_WORKER_URL ?? DEFAULT_WORKER_URL)
  .trim()
  .replace(/\/+$/, "");
const ANALYZE_URL = RAW_WORKER_URL.endsWith("/api/analyze")
  ? RAW_WORKER_URL
  : `${RAW_WORKER_URL}/api/analyze`;
const ANALYZE_TIMEOUT_MS = 30_000;

type View = "altar" | "haunted";

function isDemoFiles(files: readonly GrimoireFile[]): boolean {
  return (
    files.length > 0 &&
    files.every((file) =>
      DEMO_FILES.some(
        (demo) => demo.id === file.id && demo.name === file.name && demo.content === file.content,
      ),
    )
  );
}

async function analyzeFileLive(file: GrimoireFile): Promise<Curse[]> {
  const response = await fetch(ANALYZE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileId: file.id, filename: file.name, content: file.content }),
    signal: AbortSignal.timeout(ANALYZE_TIMEOUT_MS),
  });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`${file.name}: the Worker returned a non-JSON response (HTTP ${response.status}).`);
  }
  const record = body as { curses?: unknown; error?: unknown } | null;
  if (!response.ok) {
    const reason = typeof record?.error === "string" ? record.error : `HTTP ${response.status}`;
    throw new Error(`${file.name}: ${reason}`);
  }
  try {
    return validateCurses(record?.curses, file.id);
  } catch (error) {
    throw new Error(`${file.name}: ${error instanceof Error ? error.message : "invalid curses."}`);
  }
}

export default function App() {
  const [view, setView] = useState<View>("altar");
  const [files, setFiles] = useState<GrimoireFile[]>([]);
  const [curses, setCurses] = useState<Curse[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [purifyingId, setPurifyingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<GrimoireMode>("demo");
  const [liveError, setLiveError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [muted, setMuted] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    setRitualSoundMuted(next);
    setMuted(next);
  };

  const vitality = useMemo(() => calculateVitality(curses), [curses]);
  const edges = useMemo(() => buildImportEdges(files), [files]);

  const selectedFile = files.find((file) => file.id === selectedFileId) ?? null;
  const selectedCurses = useMemo(
    () => curses.filter((curse) => curse.fileId === selectedFileId),
    [curses, selectedFileId],
  );
  const purifyingFileId =
    curses.find((curse) => curse.id === purifyingId)?.fileId ?? null;
  const activeCount = curses.filter((curse) => !curse.exorcised).length;
  const allExorcised = curses.length > 0 && activeCount === 0;

  // Complete the ritual after 500ms: mark the curse exorcised, which lowers the
  // file's glow and raises the Vitality Score.
  useEffect(() => {
    if (purifyingId === null) return;
    const timer = window.setTimeout(() => {
      setCurses((previous) =>
        previous.map((curse) =>
          curse.id === purifyingId ? { ...curse, exorcised: true } : curse,
        ),
      );
      setPurifyingId(null);
    }, RITUAL_MS);
    return () => window.clearTimeout(timer);
  }, [purifyingId]);

  const summonDemo = () => {
    playRitualSound("summon");
    setFiles(DEMO_FILES.map((file) => ({ ...file })));
    setCurses([]);
    setSelectedFileId(null);
    setPurifyingId(null);
    setNotice(null);
    setLiveError(null);
    setMode("demo");
    setView("altar");
  };

  const showCurses = (nextCurses: Curse[], nextFiles: GrimoireFile[]) => {
    const firstCursedFile = nextFiles.find((file) =>
      nextCurses.some((curse) => curse.fileId === file.id),
    );
    setCurses(nextCurses);
    setPurifyingId(null);
    setSelectedFileId(firstCursedFile?.id ?? null);
    setNotice(null);
    setLiveError(null);
    setView("haunted");
  };

  const runDemo = (demoFiles: GrimoireFile[]) => {
    const fileIds = new Set(demoFiles.map((file) => file.id));
    const matching = DEMO_CURSES.filter((curse) => fileIds.has(curse.fileId));
    setMode("demo");
    showCurses(matching.map((curse) => ({ ...curse, exorcised: false })), demoFiles);
  };

  // Demo fixture: pre-computed, offline. Anything else: Live Mode, one Worker call per file.
  const analyze = async () => {
    if (analyzing) return;
    if (isDemoFiles(files)) {
      runDemo(files);
      return;
    }
    const targets = files.filter((file) => file.content.trim().length > 0);
    setAnalyzing(true);
    setLiveError(null);
    setNotice("Consulting the Live Altar. Analyzing each file...");
    try {
      const results = await Promise.all(targets.map(analyzeFileLive));
      setMode("live");
      showCurses(results.flat().map((curse) => ({ ...curse, exorcised: false })), files);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown error.";
      setLiveError(`Live analysis failed. ${reason}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const fallbackToDemo = () => {
    const demoFiles = DEMO_FILES.map((file) => ({ ...file }));
    setFiles(demoFiles);
    runDemo(demoFiles);
  };

  const exportSpecs = () => {
    downloadSpecZip(files, curses).catch(() =>
      setNotice("Could not generate the .zip export."),
    );
  };
  const exorcise = (curseId: string) => {
    if (purifyingId !== null) return;
    playRitualSound("exorcise");
    setPurifyingId(curseId);
  };

  const exorciseAll = () => {
    if (purifyingId !== null || activeCount === 0) return;
    playRitualSound("exorcise");
    setCurses((previous) => previous.map((curse) => ({ ...curse, exorcised: true })));
  };

  const backToAltar = () => {
    if (purifyingId !== null) return;
    setView("altar");
  };

  return (
    <div className="flex min-h-full flex-col">
      <HudBar
        vitality={vitality}
        mode={mode}
        activeCount={activeCount}
        onExorciseAll={curses.length > 0 ? exorciseAll : undefined}
        onExport={curses.length > 0 ? exportSpecs : undefined}
        muted={muted}
        onToggleMute={toggleMute}
      />
      {liveError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-crimson bg-slate px-6 py-3 text-sm text-crimson">
          <span>{liveError}</span>
          <button
            type="button"
            onClick={fallbackToDemo}
            className="rounded border border-violet px-3 py-1.5 text-violet transition hover:brightness-125"
          >
            Switch to Demo Mode
          </button>
        </div>
      )}
      {notice && (
        <p role="status" className="border-b border-altar bg-slate px-6 py-2 text-sm text-ember">
          {notice}
        </p>
      )}

      {view === "altar" ? (
        <main className="flex-1">
          <AltarView
            files={files}
            onFilesChange={setFiles}
            onSummonDemo={summonDemo}
            onAnalyze={() => void analyze()}
          />
        </main>
      ) : (
        <main className="flex flex-1 flex-col lg:flex-row">
          <section className="relative h-[60vh] min-h-[420px] flex-1 lg:h-[calc(100vh-5rem)]">
            <div className="absolute left-4 top-4 z-10">
              <button
                type="button"
                onClick={backToAltar}
                disabled={purifyingId !== null}
                className="rounded border border-altar bg-slate px-3 py-2 text-sm text-parchment transition hover:border-violet hover:text-violet disabled:cursor-not-allowed disabled:opacity-40"
              >
                Back to Altar
              </button>
            </div>
            <HauntedGraph
              files={files}
              edges={edges}
              curses={curses}
              selectedFileId={selectedFileId}
              purifyingFileId={purifyingFileId}
              onSelectFile={setSelectedFileId}
            />
          </section>

          <div className="w-full border-t border-altar lg:w-[28rem] lg:border-l lg:border-t-0 lg:overflow-y-auto">
            {allExorcised && (
              <div
                role="status"
                className="resurrected-banner border-b border-emerald bg-slate px-6 py-4 text-center"
              >
                <p className="font-grimoire text-lg font-bold text-emerald">
                  Codebase Resurrected — {vitality}/100 Vitality
                </p>
                <div className="mt-2 flex justify-center">
                  <ThreatBreakdown curses={curses} />
                </div>
              </div>
            )}
            <ExorcismPanel
              key={selectedFileId ?? "none"}
              file={selectedFile}
              curses={selectedCurses}
              purifyingId={purifyingId}
              onExorcise={exorcise}
            />
          </div>
        </main>
      )}
    </div>
  );
}
