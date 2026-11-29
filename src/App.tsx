import { useMemo, useState } from "react";
import { AltarView } from "./components/AltarView";
import { HudBar } from "./components/HudBar";
import { DEMO_CURSES, DEMO_FILES } from "./data/demoFixture";
import type { Curse, GrimoireFile } from "./types/grimoire";
import { calculateVitality } from "./utils/vitality";

export default function App() {
  const [files, setFiles] = useState<GrimoireFile[]>([]);
  const [curses, setCurses] = useState<Curse[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const vitality = useMemo(() => calculateVitality(curses), [curses]);

  const summonDemo = () => {
    setFiles(DEMO_FILES.map((file) => ({ ...file })));
    setCurses([]);
    setNotice(null);
  };

  // Live Mode (Worker analysis) is not connected until T3.2. Until then, Analyze
  // reports the demo curses that match the files currently on the Altar.
  const analyze = () => {
    const fileIds = new Set(files.map((file) => file.id));
    const matching = DEMO_CURSES.filter((curse) => fileIds.has(curse.fileId));
    setCurses(matching.map((curse) => ({ ...curse, exorcised: false })));
    setNotice(
      matching.length > 0
        ? null
        : "No demo curses match these files. Live Mode is not connected yet.",
    );
  };

  return (
    <div className="flex min-h-full flex-col">
      <HudBar vitality={vitality} mode="demo" />
      {notice && (
        <p role="status" className="border-b border-altar bg-slate px-6 py-2 text-sm text-ember">
          {notice}
        </p>
      )}
      <main className="flex-1">
        <AltarView
          files={files}
          onFilesChange={setFiles}
          onSummonDemo={summonDemo}
          onAnalyze={analyze}
        />
      </main>
    </div>
  );
}
