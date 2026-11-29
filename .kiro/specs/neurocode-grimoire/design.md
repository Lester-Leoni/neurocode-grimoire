# Design: NeuroCode Grimoire

## 1. Architecture Overview
Pure client-side React + Vite SPA hosted on **Cloudflare Pages**, paired with a stateless **Cloudflare Worker** (`/api/analyze`) for Live Mode LLM calls.

```text
[Browser SPA: React + Vite + Tailwind + React Flow + JSZip]
   ├── Demo Mode ──▶ src/data/demoFixture.ts (pre-computed Curses, 0ms, offline)
   └── Live Mode ──▶ POST /api/analyze ──▶ [Cloudflare Worker] ──▶ [api.neobrain.pp.ua]
                                                (Secrets: LLM_API_KEY, LLM_API_URL)
```

## 2. Core Data Model (`src/types/grimoire.ts`)
- `GrimoireFile`: `{ id: string; name: string; content: string; }`
- `CurseType`: `'bug' | 'vulnerability' | 'dead_code' | 'antipattern'`
- `Curse`: `{ id: string; fileId: string; type: CurseType; severity: 1 | 2 | 3 | 4 | 5; title: string; explanation: string; patch: { before: string; after: string }; exorcised?: boolean; }`
- `GraphEdge`: `{ id: string; source: string; target: string; }`

## 3. Module Breakdown
- `src/utils/importParser.ts`: Regex-based `import` / `require` extractor mapping relative filenames to `GraphEdge[]`.
- `src/utils/vitality.ts`: Computes `VitalityScore` (`0..100`) from active (non-exorcised) curses.
- `src/utils/specExporter.ts`: Builds `requirements.md`, `design.md`, `tasks.md` markdown strings from current files & curses, packages them into `.kiro/specs/resurrection/` inside a `.zip` via `jszip`, and triggers download.
- `src/data/demoFixture.ts`: 3–4 legacy JS files (`auth.js`, `cart.js`, `legacyApi.js`, `utils.js`) with 6 pre-computed curses spanning all 4 `CurseType` values.
- `src/components/HudBar.tsx`: Persistent top bar with Vitality Score gauge, Mode badge, and Export `.kiro/specs` button.
- `src/components/AltarView.tsx`: Multi-file editor + **"Summon Demo Code"** + **"Analyze Code"** CTA.
- `src/components/HauntedGraph.tsx`: React Flow canvas with custom `FileNode` showing severity glow/pulse and purified emerald state.
- `src/components/ExorcismPanel.tsx`: Selected file's curse list, before/after diff block, and **"Exorcise Curse"** ritual button.
- `worker/src/index.ts`: Stateless Cloudflare Worker accepting `{ filename, content }`, calling configured LLM endpoint with strict JSON prompt, validating output schema, returning `{ curses }` or `{ error }`.
