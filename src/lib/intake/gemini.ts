import "server-only";
import { z } from "zod";
import type { LlmUsage } from "@/lib/guards/cost";

/**
 * Minimal client for Google's Gemini Interactions API, using plain fetch.
 * Request and response shapes follow the official docs:
 * https://aistudio.google.com/api-reference/interactions-api
 */
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
/** Pin the API revision used in Google's structured-output example, so behaviour doesn't change under us. */
const API_REVISION = "2026-05-20";

export interface GeminiRequest {
  apiKey: string;
  model: string;
  systemInstruction: string;
  input: string;
  jsonSchema: object;
  maxOutputTokens: number;
  timeoutMs: number;
}

export type GeminiResult =
  | { ok: true; text: string; usage: LlmUsage }
  | {
      ok: false;
      kind: "timeout" | "network" | "rate_limited" | "unavailable" | "http_error" | "bad_response" | "incomplete";
      status?: number;
      /** Provider's own error text, for server logs only (never sent to the browser). */
      detail?: string;
      /** Present when the provider still reported usage (e.g. an incomplete answer), so we can bill it. */
      usage?: LlmUsage;
    };

/** Only the parts of the response we use; anything else is ignored. */
const responseSchema = z.object({
  status: z.string(),
  steps: z
    .array(
      z.object({
        type: z.string(),
        content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
      }),
    )
    .default([]),
  usage: z
    .object({
      total_input_tokens: z.number().default(0),
      total_output_tokens: z.number().default(0),
      total_thought_tokens: z.number().default(0),
    })
    .optional(),
});

/** One call, no retries: a retry would double the cost, and the user has the manual form. */
export async function callGemini(req: GeminiRequest): Promise<GeminiResult> {
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": req.apiKey,
        "Api-Revision": API_REVISION,
      },
      body: JSON.stringify({
        model: req.model,
        system_instruction: req.systemInstruction,
        input: req.input,
        store: false, // don't keep users' descriptions on Google's side
        // Extraction doesn't need reasoning. gemini-3.5-flash-lite accepts "minimal"
        // (gemini-4-hydrogen rejected it with 400; see PROMPTS.md).
        generation_config: { max_output_tokens: req.maxOutputTokens, thinking_level: "minimal" },
        response_format: { type: "text", mime_type: "application/json", schema: req.jsonSchema },
      }),
      signal: AbortSignal.timeout(req.timeoutMs),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    return { ok: false, kind: timedOut ? "timeout" : "network" };
  }

  if (!res.ok) {
    // Error body per the docs: { "error": { "code": "...", "message": "..." } }
    const body = await res.json().catch(() => null);
    const detail = body?.error ? `${body.error.code ?? ""}: ${body.error.message ?? ""}`.slice(0, 500) : undefined;
    // 429: our quota. 503: the model is overloaded ("high demand"). Both mean "busy, not your fault".
    const kind = res.status === 429 ? "rate_limited" : res.status === 503 ? "unavailable" : "http_error";
    return { ok: false, kind, status: res.status, detail };
  }

  const parsed = responseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) return { ok: false, kind: "bad_response", status: res.status };

  const u = parsed.data.usage;
  const usage: LlmUsage | undefined = u && {
    inputTokens: u.total_input_tokens,
    outputTokens: u.total_output_tokens,
    thoughtTokens: u.total_thought_tokens,
  };

  // e.g. "incomplete" when the output cap was hit: the JSON would be cut off.
  if (parsed.data.status !== "completed") return { ok: false, kind: "incomplete", status: res.status, usage };

  const text = parsed.data.steps
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("");
  if (!text || !usage) return { ok: false, kind: "bad_response", status: res.status, usage };

  return { ok: true, text, usage };
}
