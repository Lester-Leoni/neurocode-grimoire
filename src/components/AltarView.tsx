import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import type { GrimoireFile } from "../types/grimoire";
import {
  candidatesFromDrop,
  expandZipCandidates,
  fromBrowserFile,
  loadProjectFiles,
  type CandidateFile,
} from "../utils/fileLoader";

/** webkitdirectory is non-standard, so React's input typings omit it. */
const FOLDER_INPUT_ATTRS = { webkitdirectory: "" } as Record<string, string>;

interface AltarViewProps {
  files: GrimoireFile[];
  onFilesChange: (files: GrimoireFile[]) => void;
  onSummonDemo: () => void;
  onAnalyze: () => void;
}

let fileCounter = 0;

function createFileId(): string {
  fileCounter += 1;
  return `file-${Date.now().toString(36)}-${fileCounter}`;
}

/** Altar: add, edit, and remove JS/TS files, then summon the demo or analyze the code. */
export function AltarView({
  files,
  onFilesChange,
  onSummonDemo,
  onAnalyze,
}: AltarViewProps) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canAnalyze = files.some((file) => file.content.trim().length > 0);
  const [dragging, setDragging] = useState(false);
  const [loadMessage, setLoadMessage] = useState<string | null>(null);

  const loadCandidates = async (candidates: CandidateFile[]) => {
    try {
      const result = await loadProjectFiles(candidates, createFileId);
      if (result.files.length === 0) {
        setLoadMessage(
          "No .js, .jsx, .ts or .tsx files under 20KB were found (node_modules, dist and .git are ignored).",
        );
        return;
      }
      onFilesChange([...files, ...result.files]);
      setLoadMessage(
        `Loaded ${result.files.length} file${result.files.length === 1 ? "" : "s"} onto the Altar.` +
          (result.skipped > 0 ? ` Skipped ${result.skipped} (type, size, ignored folder, or 10-file cap).` : ""),
      );
    } catch {
      setLoadMessage("Could not read the selected files.");
    }
  };

  const onPickFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []).map(fromBrowserFile);
    event.target.value = "";
    void expandZipCandidates(picked)
      .then(loadCandidates)
      .catch(() => setLoadMessage("Could not read the selected files or .zip archive."));
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    // Entries must be read synchronously from the event, before the first await.
    const transfer = event.dataTransfer;
    void candidatesFromDrop(transfer)
      .then(loadCandidates)
      .catch(() => setLoadMessage("Could not read the dropped files."));
  };

  const addFile = () => {
    onFilesChange([
      ...files,
      { id: createFileId(), name: `module${files.length + 1}.js`, content: "" },
    ]);
  };

  const updateFile = (id: string, patch: Partial<Omit<GrimoireFile, "id">>) => {
    onFilesChange(
      files.map((file) => (file.id === id ? { ...file, ...patch } : file)),
    );
  };

  const removeFile = (id: string) => {
    onFilesChange(files.filter((file) => file.id !== id));
  };

  return (
    <section
      className={`mx-auto flex w-full max-w-4xl flex-col gap-6 p-6 ${dragging ? "outline outline-2 outline-dashed outline-violet" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-grimoire text-2xl text-parchment">The Altar</h2>
          <p className="text-sm text-ash">
            Place legacy JS/TS files on the altar, then analyze them for curses.
          </p>
        </div>
        <button
          type="button"
          onClick={onSummonDemo}
          className="rounded border border-violet px-4 py-2 text-sm text-violet transition hover:brightness-125"
        >
          Summon Demo Code
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded border border-dashed border-altar bg-slate p-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded border border-violet px-4 py-2 text-sm text-parchment transition hover:bg-violet/20"
        >
          Load Files / .zip
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".js,.jsx,.ts,.tsx,.zip"
          onChange={onPickFiles}
          className="hidden"
          data-testid="file-zip-input"
        />
        <button
          type="button"
          onClick={() => folderInputRef.current?.click()}
          className="rounded border border-altar px-4 py-2 text-sm text-parchment transition hover:border-violet hover:text-violet"
        >
          Load Folder
        </button>
        <input
          ref={folderInputRef}
          type="file"
          multiple
          accept=".js,.jsx,.ts,.tsx"
          onChange={onPickFiles}
          className="hidden"
          data-testid="folder-input"
          {...FOLDER_INPUT_ATTRS}
        />
        <p className="text-xs text-ash">
          Or drop .zip archives, files, or a folder here. Reads .js, .jsx, .ts and .tsx under 20KB, up to 10 files, locally in your browser.
        </p>
        {loadMessage && (
          <p role="status" className="w-full text-xs text-ember">
            {loadMessage}
          </p>
        )}
      </div>

      <ul className="flex flex-col gap-4">
        {files.map((file) => (
          <li
            key={file.id}
            className="flex flex-col gap-3 rounded border border-altar bg-slate p-4"
          >
            <div className="flex items-center gap-3">
              <label className="flex flex-1 flex-col gap-1 text-xs text-ash">
                File name
                <input
                  type="text"
                  value={file.name}
                  onChange={(event) =>
                    updateFile(file.id, { name: event.target.value })
                  }
                  className="rounded border border-altar bg-void px-3 py-2 font-mono text-sm text-parchment focus:border-violet focus:outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => removeFile(file.id)}
                className="self-end rounded border border-altar px-3 py-2 text-sm text-ash transition hover:border-crimson hover:text-crimson"
              >
                Remove file
              </button>
            </div>
            <label className="flex flex-col gap-1 text-xs text-ash">
              Code
              <textarea
                value={file.content}
                onChange={(event) =>
                  updateFile(file.id, { content: event.target.value })
                }
                rows={8}
                spellCheck={false}
                className="resize-y rounded border border-altar bg-void px-3 py-2 font-mono text-sm text-parchment focus:border-violet focus:outline-none"
              />
            </label>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={addFile}
          className="rounded border border-altar px-4 py-2 text-sm text-parchment transition hover:border-violet hover:text-violet"
        >
          Add file
        </button>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={!canAnalyze}
          className="rounded bg-violet px-6 py-3 text-base font-semibold text-parchment transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Analyze Code
        </button>
      </div>
    </section>
  );
}
