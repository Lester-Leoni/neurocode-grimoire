# Implementation Tasks: NeuroCode Grimoire

## Day 1 — Scaffold, Altar & Demo Fixture (29–30.11)
- [x] **T1.1:** Initialize Vite + React + TypeScript + Tailwind + `@xyflow/react` + `jszip` (`package.json`, `tsconfig.json`, `tailwind.config.js`, dark grimoire CSS tokens).
- [x] **T1.2:** Create `src/types/grimoire.ts` and `src/utils/vitality.ts` (Vitest/unit-testable score calculation).
- [x] **T1.3:** Create `src/data/demoFixture.ts` with 4 legacy JS files (`auth.js`, `cart.js`, `legacyApi.js`, `utils.js`) and 6 pre-computed curses (starting Vitality ~36/100).
- [x] **T1.4:** Build `src/components/HudBar.tsx` and `src/components/AltarView.tsx` (add/edit/remove files + "Summon Demo Code" + "Analyze Code").

## Day 2 — Haunted Graph, Exorcism & KILL-GATE (30.11–01.12)
- [x] **T2.1:** Implement `src/utils/importParser.ts` (JS/TS `import`/`require` edge builder) and `src/components/HauntedGraph.tsx` with custom pulsing `FileNode`.
- [x] **T2.2:** Build `src/components/ExorcismPanel.tsx` (curse cards, before/after diff, "Exorcise Curse" animation + state update).
- [x] **T2.3:** Wire full Demo Mode E2E flow in `src/App.tsx`: Altar -> Haunted Graph -> Exorcism -> Vitality 100.
- [x] **KILL-GATE (01.12 evening):** Verify full 60-second E2E demo run with zero crashes or manual workarounds.

## Day 3 — Live Worker, `.kiro/specs` Export & Deploy (02.12)
- [x] **T3.1:** Implement `src/utils/specExporter.ts` (client-side `.zip` containing `.kiro/specs/resurrection/{requirements,design,tasks}.md`).
- [x] **T3.2:** Implement `worker/src/index.ts` (Cloudflare Worker proxy with strict JSON schema validation + graceful error fallback in UI).
- [ ] **T3.3:** Deploy frontend to Cloudflare Pages and Worker to Cloudflare Workers; verify live URL.

## Day 4–5 — Costume Polish, Video, Blog & Submit (03–04.12)
- [x] **T4.1:** Polish Dark Grimoire costume, copy purified code, Resurrected banner, and Web Audio ritual sound.
- [ ] **T4.4:** Top-10 Upgrade: Grimoire typography (`Cinzel` + `JetBrains Mono`) & arcane background, "Exorcise All" ritual button, `purified/` files inside `.zip` export, Vitest unit tests, and `README.md`.
- [ ] **T4.2:** Record & edit <=3-min demo video per `docs/video-script.md`; publish YouTube/Vimeo link.
- [ ] **T4.3:** Write Devpost write-up, Kiro blog post (for 2,000 credits bonus), and Social Blitz post.
- [ ] **T5.1:** Final `.kiro/` check (not in `.gitignore`), verify live URL, submit on Devpost morning of **04.12** (Kyiv time).
