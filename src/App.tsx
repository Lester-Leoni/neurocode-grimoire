import { useEffect, useMemo, useState } from "react";
import { AltarView } from "./components/AltarView";
import { ExorcismPanel } from "./components/ExorcismPanel";
import { HauntedGraph } from "./components/HauntedGraph";
import { HudBar } from "./components/HudBar";
import { DEMO_CURSES, DEMO_FILES } from "./data/demoFixture";
import type { Curse, GrimoireFile } from "./types/grimoire";
import { buildImportEdges } from "./utils/importParser";
import { calculateVitality } from "./utils/vitality";

/** Length of the purification ritual, matching the .ritual-flash animation. */
const RITUAL_MS = 500;

type View = "altar" | "haunted";

export default function App() {
  const [view, setView] = useState<View>("altar");
  const [files, setFiles] = useState<GrimoireFile[]>([]);
  const [curses, setCurses] = useState<Curse[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [purifyingId, setPurifyingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const vitality = useMemo(() => calculateVitality(curses), [curses]);
  const edges = useMemo(() => buildImportEdges(files), [files]);

  const selectedFile = files.find((file) => file.id === selectedFileId) ?? null;
  const selectedCurses = useMemo(
    () => curses.filter((curse) => curse.fileId === selectedFileId),
    [curses, selectedFileId],
  );
  const purifyingFileId =
    curses.find((curse) => curse.id === purifyingId)?.fileId ?? null;
  const allExorcised = curses.length > 0 && curses.every((curse) => curse.exorcised);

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
    setFiles(DEMO_FILES.map((file) => ({ ...file })));
    setCurses([]);
    setSelectedFileId(null);
    setPurifyingId(null);
    setNotice(null);
    setView("altar");
  };

  // Live Mode (Worker analysis) is not connected until T3.2. Until then, Analyze
  // loads the demo curses that match the files currently on the Altar.
  const analyze = () => {
    const fileIds = new Set(files.map((file) => file.id));
    const matching = DEMO_CURSES.filter((curse) => fileIds.has(curse.fileId));
    if (matching.length === 0) {
      setNotice("No demo curses match these files. Live Mode is not connected yet.");
      return;
    }
    const firstCursedFile = files.find((file) =>
      matching.some((curse) => curse.fileId === file.id),
    );
    setCurses(matching.map((curse) => ({ ...curse, exorcised: false })));
    setPurifyingId(null);
    setSelectedFileId(firstCursedFile?.id ?? null);
    setNotice(null);
    setView("haunted");
  };

  const exorcise = (curseId: string) => {
    if (purifyingId !== null) return;
    setPurifyingId(curseId);
  };

  const backToAltar = () => {
    if (purifyingId !== null) return;
    setView("altar");
  };

  return (
    <div className="flex min-h-full flex-col">
      <HudBar vitality={vitality} mode="demo" />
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
            onAnalyze={analyze}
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
              <p role="status" className="border-b border-altar px-6 py-3 text-sm font-semibold text-emerald">
                All curses exorcised. The Code Vitality Score is {vitality}.
              </p>
            )}
            <ExorcismPanel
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
