import { MODELS } from "@/lib/catalog/models";
import { TIERS } from "@/lib/catalog/tiers";
import { db } from "@/lib/db/supabase";
import { clientIp, hashIp } from "@/lib/guards/clientIp";
import { MAX_REPORT_BODY_BYTES, RATE_LIMITS } from "@/lib/guards/limits";
import { checkRateLimit } from "@/lib/guards/rateLimit";
import { buildSnapshot, newSlug } from "@/lib/report/build";
import { saveReportRequestSchema } from "@/lib/report/schema";

/** Postgres error code for a unique-constraint violation. */
const UNIQUE_VIOLATION = "23505";

/**
 * POST /api/reports  { workload, assumptions, source }  ->  201 { slug }
 *
 * Saves a report so it gets a public /r/<slug> page. Called only when the
 * user clicks "Get a shareable link".
 *   1. Size and shape checks.  2. Per-IP rate limit.
 *   3. Re-run the engine here (never trust numbers from the browser).
 *   4. Insert with a random slug.
 * No personal data is accepted or stored here; email lives in `leads`.
 */
export async function POST(request: Request): Promise<Response> {
  const fail = (status: number, message: string) => Response.json({ message }, { status });

  const secret = process.env.IP_HASH_SECRET;
  if (!secret) return fail(503, "Sharing is turned off right now.");

  // 1. Size first (cheap), then shape.
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_REPORT_BODY_BYTES) return fail(413, "That report is too large to save.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(400, "Couldn't read the report.");
  }
  const parsed = saveReportRequestSchema.safeParse(json);
  if (!parsed.success) return fail(400, "Some fields are missing or out of range. Check the form and try again.");

  // 2. Rate limit (fails closed if the database is down).
  const client = db();
  const ipHash = hashIp(clientIp(request.headers), secret);
  if (!(await checkRateLimit(client, "reports", ipHash, RATE_LIMITS.reports))) {
    return fail(429, "You've created a lot of links in a short time. Please try again later.");
  }

  // 3. Our own numbers.
  const { workload, assumptions, source } = parsed.data;
  const snap = buildSnapshot(workload, assumptions, MODELS, TIERS);
  if (!snap) return fail(400, "One of the models isn't in our price list any more. Please pick it again.");

  // 4. Insert. A slug clash is astronomically unlikely, but retry once anyway.
  for (let attempt = 0; attempt < 2; attempt++) {
    const slug = newSlug();
    const { error } = await client.from("reports").insert({
      slug,
      workload: snap.workload,
      assumptions: snap.assumptions,
      result: snap.result,
      model_names: snap.modelNames,
      current_monthly: round2(snap.result.currentMonthly),
      optimized_monthly: round2(snap.result.optimizedMonthly),
      annual_savings: round2(snap.result.annualSavings),
      engine_version: snap.engineVersion,
      catalog_checked_on: snap.catalogCheckedOn,
      source,
    });
    if (!error) return Response.json({ slug }, { status: 201 });
    if (error.code !== UNIQUE_VIOLATION) {
      console.error("report insert failed", { code: error.code, message: error.message });
      break;
    }
  }
  return fail(500, "Couldn't save the report. Please try again.");
}

/** Columns are numeric(14,2); round here so the stored value is what we mean, not Postgres's rounding. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
