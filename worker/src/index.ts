import { validateCurses } from "../../src/utils/curseValidator";

interface Env {
  LLM_API_KEY: string;
  LLM_API_URL: string;
  LLM_MODEL?: string;
  ALLOWED_ORIGIN?: string;
}

const MAX_CONTENT_CHARS = 20_000;

const SYSTEM_PROMPT = `You are a legacy JS/TS code auditor. Analyze the given file and reply with ONLY a JSON array (no prose, no markdown fences). Each item must be exactly:
{"type":"bug"|"vulnerability"|"dead_code"|"antipattern","severity":1|2|3|4|5,"title":string,"explanation":string,"patch":{"before":string,"after":string}}
Return [] if the file is clean. Report at most 5 curses.`;

function json(body: unknown, status: number, env: Env): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN ?? "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

/** Extracts a JSON array from model output, tolerating accidental code fences. */
function parseModelJson(text: string): unknown {
  const stripped = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(stripped);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return json(null, 204, env);
    if (url.pathname !== "/api/analyze") {
      return json({ error: "Not found." }, 404, env);
    }
    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405, env);
    }
    if (!env.LLM_API_KEY || !env.LLM_API_URL) {
      return json({ error: "Worker is not configured." }, 500, env);
    }

    let input: { fileId?: unknown; filename?: unknown; content?: unknown };
    try {
      input = await request.json();
    } catch {
      return json({ error: "Request body must be JSON." }, 400, env);
    }
    const { fileId, filename, content } = input;
    if (
      typeof fileId !== "string" ||
      typeof filename !== "string" ||
      typeof content !== "string" ||
      content.trim().length === 0
    ) {
      return json({ error: "Expected { fileId, filename, content } strings." }, 400, env);
    }
    if (content.length > MAX_CONTENT_CHARS) {
      return json({ error: "File is too large to analyze." }, 413, env);
    }

    let llmText: string;
    try {
      const llmResponse = await fetch(env.LLM_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.LLM_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.LLM_MODEL || "gemini-2.5-flash",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: `Filename: ${filename}\n\n${content}` },
          ],
          temperature: 0,
        }),
      });
      if (!llmResponse.ok) {
        return json({ error: `LLM provider returned ${llmResponse.status}.` }, 502, env);
      }
      const data = (await llmResponse.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      const message = data.choices?.[0]?.message?.content;
      if (typeof message !== "string") {
        return json({ error: "LLM response had no message content." }, 502, env);
      }
      llmText = message;
    } catch {
      return json({ error: "Could not reach the LLM provider." }, 502, env);
    }

    try {
      const curses = validateCurses(parseModelJson(llmText), fileId);
      return json({ curses }, 200, env);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Invalid output.";
      return json({ error: `LLM returned invalid curses: ${reason}` }, 502, env);
    }
  },
};
