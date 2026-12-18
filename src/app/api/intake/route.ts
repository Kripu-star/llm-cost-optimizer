import { MODELS } from "@/lib/catalog/models";
import { db } from "@/lib/db/supabase";
import { clientIp, hashIp } from "@/lib/guards/clientIp";
import { actualCostUsd, worstCaseCostUsd } from "@/lib/guards/cost";
import { checkDescription } from "@/lib/guards/input";
import { INTAKE_LIMITS, RATE_LIMITS } from "@/lib/guards/limits";
import { checkRateLimit } from "@/lib/guards/rateLimit";
import { reserveSpend, settleSpend } from "@/lib/guards/spendCap";
import { readIntakeConfig } from "@/lib/intake/config";
import { callGemini } from "@/lib/intake/gemini";
import { parseIntakeOutput } from "@/lib/intake/parse";
import { buildSystemInstruction, wrapDescription } from "@/lib/intake/prompt";
import { intakeJsonSchema } from "@/lib/intake/schema";

/**
 * Platform limit for this route, in seconds. Must be a literal number (read at
 * build time) and longer than INTAKE_LIMITS.timeoutMs, so our own timeout and
 * fallback message fire before the platform kills the request.
 */
export const maxDuration = 30;

/**
 * POST /api/intake  { description: string }
 *
 * Every failure returns { fallback: true, message } so the page can show the
 * message and keep the manual form. Order matters: the cheap checks run
 * first, and money is only reserved once everything else has passed.
 *   1. AI configured?  2. Length.  3. Per-IP rate limit.  4. Reserve spend.
 *   5. Call the LLM.   6. Settle spend.  7. Validate the output.
 */
export async function POST(request: Request): Promise<Response> {
  const fallback = (status: number, message: string) => Response.json({ fallback: true, message }, { status });

  // 1. Missing key, price or cap: AI intake is off.
  const config = readIntakeConfig(process.env);
  if (!config) return fallback(503, "The AI assistant is turned off right now. Please fill in the form below.");

  // 2. Input length, before touching the database or the LLM.
  const body = await request.json().catch(() => null);
  const check = checkDescription(body?.description);
  if (!check.ok) return fallback(400, check.message);

  // 3. Per-IP rate limit (fails closed if the database is down).
  const client = db();
  const ipHash = hashIp(clientIp(request.headers), config.ipHashSecret);
  if (!(await checkRateLimit(client, "intake", ipHash, RATE_LIMITS.intake))) {
    return fallback(429, "You've used the AI assistant a lot in a short time. Please fill in the form below, or try again later.");
  }

  // 4. Reserve the worst-case cost against today's cap.
  const systemInstruction = buildSystemInstruction(MODELS);
  const input = wrapDescription(check.description);
  const estimate = worstCaseCostUsd(systemInstruction + input, INTAKE_LIMITS.maxOutputTokens, config.prices);
  const day = await reserveSpend(client, estimate, config.dailyCapUsd);
  if (!day) {
    return fallback(503, "The AI assistant has reached its daily budget and resets at 00:00 UTC. Please fill in the form below.");
  }

  // 5. One LLM call, no retries.
  const startedAt = Date.now();
  const result = await callGemini({
    apiKey: config.apiKey,
    model: config.model,
    systemInstruction,
    input,
    jsonSchema: intakeJsonSchema,
    maxOutputTokens: INTAKE_LIMITS.maxOutputTokens,
    timeoutMs: INTAKE_LIMITS.timeoutMs,
  });

  // 6. Settle: real cost if the provider reported usage; otherwise keep the
  //    estimate (we can't know whether a timed-out call was billed).
  const usage = result.usage;
  await settleSpend(client, day, estimate, usage ? actualCostUsd(usage, config.prices) : estimate);

  const ms = Date.now() - startedAt;
  if (!result.ok) {
    console.error("intake LLM call failed", { ms, kind: result.kind, status: result.status, detail: result.detail });
    const message =
      result.kind === "timeout"
        ? "The AI assistant took too long. Please fill in the form below."
        : result.kind === "rate_limited" || result.kind === "unavailable"
          ? "The AI assistant is busy right now. Please fill in the form below, or try again in a few minutes."
          : "The AI assistant couldn't read that description. Please fill in the form below.";
    return fallback(502, message);
  }

  // 7. Validate against the schema in code; the provider may not enforce every rule.
  const parsed = parseIntakeOutput(result.text, new Set(MODELS.map((m) => m.id)), () => crypto.randomUUID());
  if (!parsed.ok && parsed.reason === "not_a_workload") {
    // Not an error: the model correctly refused to invent a workload. Leave the form untouched.
    return fallback(422, "That doesn't look like a description of an LLM workload. Try describing what you use LLM APIs for, how often, and which models, or fill in the form below.");
  }
  if (!parsed.ok) {
    console.error("intake output failed validation", { reason: parsed.reason, detail: parsed.detail });
    return fallback(502, "The AI assistant's answer didn't pass our checks. Please fill in the form below.");
  }

  // Timing and token counts (no user text) to tune the timeout and check the cost estimate.
  console.info("intake ok", { ms, usage: result.usage, lines: parsed.lines.length });
  return Response.json({ fallback: false, lines: parsed.lines, meta: parsed.meta });
}
