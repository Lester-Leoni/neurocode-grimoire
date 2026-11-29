---
inclusion: always
---

# Tech Stack & Architecture Constraints

## Frontend
- **Framework:** React 18+ with TypeScript and Vite
- **Styling:** Tailwind CSS
- **Graph:** `@xyflow/react` (React Flow)
- **Export:** `jszip` (client-side `.zip` generation for `.kiro/specs/`)
- **State:** In-memory React state only (no database, no localStorage persistence required)

## Backend / Hosting ($0/mo)
- **Hosting:** Cloudflare Pages
- **LLM Proxy:** Cloudflare Worker (`worker/`), reading `LLM_API_KEY` and `LLM_API_URL` from Cloudflare Secrets (`.dev.vars` locally, never committed).
- **Resilience:** Two modes — **Demo Mode** (default for fixture, zero network dependency) and **Live Mode** (user-pasted JS/TS code via Worker). If Worker fails or returns invalid JSON, display a clear, honest error banner and offer Demo Mode — never crash.

## Strict Curse JSON Schema
Every curse item returned by Demo Fixture or Live Worker must match:
```ts
export type CurseType = "bug" | "vulnerability" | "dead_code" | "antipattern";

export interface Curse {
  id: string;
  fileId: string;
  type: CurseType;
  severity: 1 | 2 | 3 | 4 | 5;
  title: string;
  explanation: string;
  patch: {
    before: string;
    after: string;
  };
}
```
