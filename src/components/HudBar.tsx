export type GrimoireMode = "demo" | "live";

interface HudBarProps {
  vitality: number;
  mode: GrimoireMode;
  /** Curses that are not yet exorcised. */
  activeCount: number;
  onExorciseAll?: () => void;
  onExport?: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const MODE_LABEL: Record<GrimoireMode, string> = {
  demo: "Demo Fixture",
  live: "Live Altar",
};

/** Persistent top bar: Vitality Score, mode badge, and the .kiro/specs export button. */
export function HudBar({
  vitality,
  mode,
  activeCount,
  onExorciseAll,
  onExport,
  muted,
  onToggleMute,
}: HudBarProps) {
  const vitalityColor =
    vitality >= 100
      ? "text-emerald"
      : vitality >= 60
        ? "text-ember"
        : "text-crimson";

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-altar bg-slate px-6 py-3">
      <div className="flex items-baseline gap-3">
        <h1 className="font-grimoire text-xl text-parchment">
          NeuroCode Grimoire
        </h1>
        <span className="rounded border border-violet px-2 py-0.5 text-xs uppercase tracking-wide text-violet">
          {MODE_LABEL[mode]}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-baseline gap-2" aria-live="polite">
          <span className="text-sm text-ash">Code Vitality Score</span>
          <span
            key={vitality}
            className={`vitality-bump font-grimoire text-3xl font-bold tabular-nums ${vitalityColor}`}
            data-testid="vitality-score"
          >
            {vitality}
          </span>
          <span className="text-sm text-ash">/ 100</span>
        </div>

        <button
          type="button"
          onClick={onExorciseAll}
          disabled={!onExorciseAll || activeCount === 0}
          className="rounded border border-crimson px-4 py-2 text-sm font-semibold text-crimson transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Exorcise All{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={muted}
          className="rounded border border-altar px-3 py-2 text-sm text-ash transition hover:border-violet hover:text-violet"
        >
          {muted ? "Sound: Muted" : "Sound: On"}
        </button>

        <button
          type="button"
          onClick={onExport}
          disabled={!onExport}
          title={!onExport ? "Run an analysis first to export .kiro/specs" : "Download resurrection-specs.zip"}
          className="rounded border border-altar px-4 py-2 text-sm text-parchment transition hover:border-violet hover:text-violet disabled:cursor-not-allowed disabled:text-ash disabled:opacity-30 disabled:hover:border-altar disabled:hover:text-ash"
        >
          Export .kiro/specs (.zip)
        </button>
      </div>
    </header>
  );
}
