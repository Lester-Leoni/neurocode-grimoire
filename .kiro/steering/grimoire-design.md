---
inclusion: always
---

# Dark Grimoire Costume — Design Tokens & UX Rules

## UX Hierarchy
- **Calm, readable structure:** One primary action per view, full human-readable labels (no cryptic icons without text), clean spacing.
- **Persistent HUD:** Top bar always shows **Code Vitality Score** (0–100), active mode badge (`Demo Fixture` / `Live Altar`), and **Export .kiro/specs (.zip)** button.

## Color Palette (Own Grimoire Theme)
- **Obsidian Void (bg-primary):** `#09090E`
- **Grimoire Slate (surface):** `#12131C`
- **Altar Border:** `#252738`
- **Aged Parchment (text-primary):** `#EAE4D7`
- **Ash Muted (text-secondary):** `#9A9589`
- **Crimson Curse (severity 4–5):** `#E5484D`
- **Ember Hex (severity 2–3):** `#F76B15`
- **Spectral Violet (accent / ritual):** `#8E4EC6`
- **Vitality Emerald (healthy / purified):** `#30A46C`

## Motion & Ritual Feedback
- Cursed nodes pulse softly proportional to severity (`animate-pulse` or subtle CSS keyframe glow).
- Clicking **Exorcise** triggers a crisp 400–600ms purification transition, strikes/clears the curse, updates the node glow to Vitality Emerald, and animates the Vitality Score upward.
