import type { GrimoireFile } from "../types/grimoire";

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
  const canAnalyze = files.some((file) => file.content.trim().length > 0);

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
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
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
