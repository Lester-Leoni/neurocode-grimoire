# Requirements: NeuroCode Grimoire (The Code Necromancer)

## 1. Altar (Code Input & Demo Summoning)
- **REQ-1.1:** The user shall be able to add, edit, and remove multiple JS/TS files (filename + code content) on the Altar screen.
- **REQ-1.2:** The user shall have a prominent **"Summon Demo Code"** button that loads a pre-built cursed legacy project (3–4 small JS files, 6 curses across `bug`, `vulnerability`, `dead_code`, and `antipattern`) without requiring network or LLM access.
- **REQ-1.3:** Clicking **"Analyze Code"** shall run Demo Mode immediately for the demo fixture, or Live Mode (via Cloudflare Worker) for user-edited code.

## 2. Haunted Graph (Curse Map)
- **REQ-2.1:** Each file shall be rendered as a custom React Flow node showing its filename, curse count, and severity-driven glow/pulse.
- **REQ-2.2:** Dependencies between files shall be extracted via simple regex parsing of `import ... from` and `require(...)` statements and rendered as directed edges.
- **REQ-2.3:** Clicking a node shall select its curses in the Exorcism Inspector panel.

## 3. Exorcism Ritual & Code Vitality Score
- **REQ-3.1:** The Inspector panel shall display each curse's type badge, severity (1–5), title, plain-English explanation, and before/after code diff.
- **REQ-3.2:** Clicking **"Exorcise Curse"** shall play a brief purification animation, mark the curse as exorcised, update the node's visual state, and recalculate the **Code Vitality Score**.
- **REQ-3.3:** **Code Vitality Score** (`0–100`) shall be calculated as `max(0, 100 - sum(curse.severity * 4))` (or normalized so the demo fixture starts around `35–45` and reaches `100` when all curses are exorcised) and remain visible in the top HUD at all times.

## 4. `.kiro/specs` Resurrection Export
- **REQ-4.1:** The user shall be able to click **"Export .kiro/specs (.zip)"** at any time after analysis.
- **REQ-4.2:** The browser shall generate a `.zip` file client-side containing `.kiro/specs/resurrection/requirements.md`, `design.md`, and `tasks.md` tailored to the analyzed files and remaining/exorcised curses.

## 5. Live Analysis Resilience (Cloudflare Worker)
- **REQ-5.1:** Live analysis shall send 1 request per file to `/api/analyze` (Cloudflare Worker proxy).
- **REQ-5.2:** The Worker response shall be validated against the strict `Curse[]` JSON schema; invalid JSON or network failure shall show an honest error banner with a 1-click fallback to Demo Mode.
