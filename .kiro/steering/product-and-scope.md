---
inclusion: always
---

# NeuroCode Grimoire — Product & Frozen Scope

## Mission & Category
- **Project:** NeuroCode Grimoire (The Code Necromancer)
- **Hackathon:** Kiroween 2026 (Devpost), Category: **Costume Contest**
- **Core Loop:** User brings legacy JS/TS code to the Altar -> Haunted Graph visualizes files & curses by severity -> Click a curse to run the Exorcism Ritual (explanation + before/after diff) -> Code Vitality Score rises -> Export a real `.kiro/specs/` resurrection plan (`.zip`).

## Frozen MVP Scope (STRICT)
**IN SCOPE ONLY:**
1. **Altar:** Multi-file code input (filename + code) and "Summon Demo Code" button.
2. **Demo Fixture:** Built-in cursed legacy project (2–4 small JS files, 5–7 curses of different types) with pre-computed analysis in bundle (works 100% offline/without LLM).
3. **Live Analysis:** 1 LLM call per file via Cloudflare Worker proxy, strict JSON schema: `{ type: "bug" | "vulnerability" | "dead_code" | "antipattern", severity: 1..5, title, explanation, patch: { before, after } }`.
4. **Haunted Graph:** React Flow graph; nodes = files, edges = `import`/`require` links (simple regex parsing, JS/TS only); node glow/pulse = sum of curse severities.
5. **Exorcism Ritual:** Curse inspector panel with explanation + diff; "Exorcise" button triggers ritual animation, removes curse, recalculates Vitality.
6. **Code Vitality Score:** `100 - weighted_sum(remaining_curses)`, always visible at top.
7. **`.kiro/specs` Export:** Client-side `.zip` generation (`requirements.md`, `design.md`, `tasks.md`) from analysis results.
8. **Dark Grimoire Costume:** Calm hierarchy, one primary action per screen, full labels.

**STRICTLY OUT OF SCOPE (DO NOT BUILD):**
- Voice / Deepgram / audio features
- GitHub API / arbitrary repo fetching
- Full AST parsing (use simple regex for `import`/`require`)
- Auth, accounts, database, project history
- Languages other than JS/TS

## Credit & Engineering Discipline
- Make targeted, granular edits. Never regenerate an entire working file for a small fix.
- Never put `.kiro/` in `.gitignore`.
- Never put API keys or secrets in frontend code or git history.
