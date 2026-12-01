import { validateCurses } from "../../src/utils/curseValidator";

interface AiBinding {
  run(
    model: string,
    input: { messages: { role: string; content: string }[]; temperature?: number; max_tokens?: number },
  ): Promise<{
    response?: string | unknown[];
    choices?: { message?: { content?: unknown } }[];
  }>;
}

interface Env {
  AI?: AiBinding;
  LLM_API_KEY?: string;
  LLM_API_URL?: string;
  LLM_MODEL?: string;
  ALLOWED_ORIGIN?: string;
}

const MAX_CONTENT_CHARS = 20_000;

const SYSTEM_PROMPT = `You are a legacy JS/TS code auditor. Analyze the given file and reply with ONLY a JSON array (no prose, no markdown fences). Each item must be exactly:
{"type":"bug"|"vulnerability"|"dead_code"|"antipattern","severity":1|2|3|4|5,"title":string,"explanation":string,"patch":{"before":string,"after":string}}
Return [] if the file is clean. Report at most 5 curses.`;

function corsHeaders(env: Env): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN ?? "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function json(body: unknown, status: number, env: Env): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(env),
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
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }
    if (url.pathname !== "/api/analyze") {
      return json({ error: "Not found." }, 404, env);
    }
    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405, env);
    }
    const apiKey = env.LLM_API_KEY?.trim();
    const apiUrl = env.LLM_API_URL?.trim();
    const model = env.LLM_MODEL?.trim() || "gemini-2.5-flash";

    if (!env.AI && (!apiKey || !apiUrl)) {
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

    let llmText: string | null = null;

    if (apiKey && apiUrl) {
      try {
        const llmResponse = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: `Filename: ${filename}\n\n${content}` },
            ],
            temperature: 0,
          }),
        });
        if (llmResponse.ok) {
          const data = (await llmResponse.json()) as {
            choices?: { message?: { content?: unknown } }[];
          };
          const message = data.choices?.[0]?.message?.content;
          if (typeof message === "string") {
            llmText = message;
          }
        }
      } catch {
        // Fall through to Cloudflare Workers AI if configured.
      }
    }

    if (llmText === null && env.AI) {
      try {
        const aiResult = await env.AI.run("@cf/qwen/qwen2.5-coder-32b-instruct", {
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: `Filename: ${filename}\n\n${content}` },
          ],
          temperature: 0,
          max_tokens: 1500,
        });
        if (Array.isArray(aiResult?.response)) {
          const curses = validateCurses(aiResult.response, fileId);
          return json({ curses }, 200, env);
        }
        const aiMessage =
          typeof aiResult?.response === "string"
            ? aiResult.response
            : aiResult?.choices?.[0]?.message?.content;
        if (typeof aiMessage === "string") {
          llmText = aiMessage;
        } else {
          return json({ error: `Unexpected AI response: ${JSON.stringify(aiResult).slice(0, 200)}` }, 502, env);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "unknown";
        return json({ error: `Workers AI analysis failed: ${msg}` }, 502, env);
      }
    }

    if (llmText === null) {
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
