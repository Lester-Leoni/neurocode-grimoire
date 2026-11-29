# NeuroCode Grimoire

NeuroCode Grimoire is a "Code Necromancer" for legacy JavaScript and TypeScript. Paste or load old code, see which files are cursed, exorcise each curse with a suggested fix, and export a `.kiro/specs` resurrection plan with the purified code.

Built for Kiroween 2026, Costume Contest category.

## What it does

1. **Altar.** Add files by name and code, or click "Summon Demo Code".
2. **Haunted Graph.** Each file is a node. Import and `require` links are edges. A node pulses in proportion to the severity of its active curses.
3. **Exorcism.** Select a node to see its curses with a before/after diff. "Exorcise Curse" runs a 500ms ritual that removes the curse. "Exorcise All" clears every remaining curse at once.
4. **Code Vitality Score.** Shown at the top at all times: `100 - sum(severity x 4)` over active curses, clamped to 0..100.
5. **Export.** "Export .kiro/specs (.zip)" downloads `resurrection-specs.zip`:
   - `.kiro/specs/resurrection/requirements.md`, `design.md`, `tasks.md` generated from the analysis.
   - `purified/` with every analyzed file, with exorcised patches applied.

## Demo Mode vs Live Mode

| | Demo Mode | Live Mode |
|---|---|---|
| Trigger | The Altar holds the unmodified demo fixture (4 files, 6 curses). | Any other code on the Altar. |
| Analysis | Pre-computed in `src/data/demoFixture.ts`. | One LLM call per file through the Cloudflare Worker. |
| Network | None. Works offline. | Requires the Worker. |
| Badge | `Demo Fixture` | `Live Altar` |

Live Mode validates every response against the strict curse schema in `src/utils/curseValidator.ts`. If the Worker fails or returns invalid JSON, the app shows an error banner with a "Switch to Demo Mode" button. It does not crash.

## Architecture

```
src/
  App.tsx                 State machine: Altar -> Haunted Graph; Demo vs Live analysis
  components/
    AltarView.tsx         File input, Summon Demo, Analyze
    HudBar.tsx            Vitality Score, mode badge, Exorcise All, Export, sound toggle
    HauntedGraph.tsx      React Flow graph (@xyflow/react) with severity-glow file nodes
    ExorcismPanel.tsx     Curse inspector, diffs, Exorcise Curse, Copy Purified Code
  data/demoFixture.ts     Offline fixture: files and pre-computed curses
  types/grimoire.ts       GrimoireFile, Curse, GraphEdge types
  utils/
    vitality.ts           Code Vitality Score
    importParser.ts       Regex import/require edge builder (JS/TS only)
    curseValidator.ts     Strict schema check for untrusted Worker output
    purify.ts             Applies exorcised before -> after patches to file content
    specExporter.ts       Builds the resurrection-specs.zip (jszip)
    ritualSound.ts        Web Audio chimes; no audio files
worker/
  src/index.ts           POST /api/analyze: calls the LLM, returns schema-checked JSON
```

Key decisions:

- **State lives in React memory.** There is no database, no auth, and no localStorage.
- **The API key never reaches the browser.** The Worker reads `LLM_API_KEY` and `LLM_API_URL` from Cloudflare secrets. Locally they come from `worker/.dev.vars`, which is git-ignored.
- **Curse ids and file ids are assigned by the app.** The model's payload is never trusted for ids.
- **Parsing is regex-based.** Full AST parsing is out of scope for the MVP.

## Run it locally

```bash
npm install
npm run dev              # frontend on http://localhost:5173
npm test                 # unit tests (Vitest)
npm run build            # type-check (tsc --noEmit) and production build
```

For Live Mode, start the Worker and point the frontend at it:

```bash
cd worker
cp .dev.vars.example .dev.vars   # then put your real LLM_API_KEY in it
npx wrangler dev                 # serves http://localhost:8787/api/analyze
```

Set `VITE_WORKER_URL=http://localhost:8787` in a `.env.local` file at the project root. Without it, the frontend calls the relative path `/api/analyze`.

## Tests

Vitest covers the pure logic: `vitality.ts`, `importParser.ts`, `curseValidator.ts`, and `purify.ts`. Run them with `npm test`.

## How Kiro was used

- **`.kiro/specs/neurocode-grimoire/`** holds the three spec documents: `requirements.md` (the frozen MVP scope and acceptance criteria), `design.md` (architecture and component contracts), and `tasks.md` (the day-by-day task list). Each task was ticked off there as it finished. The export feature generates the same three files for the user's own code.
- **`.kiro/steering/`** holds three always-on rule files that shaped the work:
  - `product-and-scope.md` fixed the MVP scope and kept out-of-scope features (voice, GitHub fetching, auth, languages beyond JS/TS) out of the build.
  - `tech-stack.md` set the React, Vite, Tailwind, `@xyflow/react`, and `jszip` stack, the Worker proxy, and the strict curse JSON schema.
  - `grimoire-design.md` defined the color tokens, the HUD requirements, and the ritual motion rules.
- **`.kiro/hooks/`** holds two file-save hooks:
  - `test-on-save.kiro.hook` runs `npx vitest run` when a utility module or `*.test.ts` file is edited.
  - `typecheck-on-save.kiro.hook` runs `npx tsc --noEmit` when a TypeScript source file is edited.

  Together they catch regressions as the code is edited, instead of at the end.
- **`.kiro/` is committed.** It is deliberately not in `.gitignore`, because the specs and hooks are part of the submission.

## License

See [LICENSE](LICENSE).
