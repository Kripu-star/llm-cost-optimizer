import { MODELS } from "@/lib/catalog/models";
import { TIERS } from "@/lib/catalog/tiers";
import { db } from "@/lib/db/supabase";
import { buildReportEmail } from "@/lib/email/reportEmail";
import { sendEmail } from "@/lib/email/resend";
import { clientIp, hashIp } from "@/lib/guards/clientIp";
import { LEAD_RATE_LIMITS, MAX_REPORT_BODY_BYTES } from "@/lib/guards/limits";
import { checkRateLimit } from "@/lib/guards/rateLimit";
import { leadRequestSchema } from "@/lib/leads/schema";
import { buildSnapshot } from "@/lib/report/build";
import { insertReport } from "@/lib/report/save";

/** The email call has its own 10 s timeout; this leaves room for the database work around it. */
export const maxDuration = 20;

/**
 * POST /api/leads  { workload, assumptions, source, email, company?, role?, spendBand?, wantsCall, priceAlerts }
 *   -> 201 { slug, emailSent }
 *
 * Shown only after the user has seen their results (the brief's rule).
 *   1. Size and shape checks.  2. Honeypot.  3. Per-IP rate limit.
 *   4. Save the report (server-side numbers) and the lead, in separate tables.
 *   5. Email the report link. If email isn't configured or fails, the lead is
 *      still saved and the page shows the link, so the user loses nothing.
 * The email address is never logged.
 */
export async function POST(request: Request): Promise<Response> {
  const fail = (status: number, message: string) => Response.json({ message }, { status });

  const secret = process.env.IP_HASH_SECRET;
  if (!secret) return fail(503, "Saving reports is turned off right now.");

  // 1. Size, then shape.
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_REPORT_BODY_BYTES) return fail(413, "That report is too large to save.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(400, "Couldn't read the form.");
  }
  const parsed = leadRequestSchema.safeParse(json);
  if (!parsed.success) {
    const emailIssue = parsed.error.issues.find((i) => i.path[0] === "email");
    return fail(400, emailIssue ? "Enter a valid email address." : "Some fields are missing or out of range.");
  }
  const lead = parsed.data;

  // 2. Honeypot filled in: almost certainly a bot. Pretend it worked, store nothing.
  if (lead.website !== "") return Response.json({ slug: null, emailSent: true }, { status: 201 });

  // 3. Rate limit (fails closed).
  const client = db();
  const ipHash = hashIp(clientIp(request.headers), secret);
  if (!(await checkRateLimit(client, "leads", ipHash, LEAD_RATE_LIMITS))) {
    return fail(429, "Too many requests from your network. Please try again later.");
  }

  // 4. Report, then lead.
  const snap = buildSnapshot(lead.workload, lead.assumptions, MODELS, TIERS);
  if (!snap) return fail(400, "One of the models isn't in our price list any more. Please pick it again.");
  const report = await insertReport(client, snap, lead.source);
  if (!report) return fail(500, "Couldn't save your report. Please try again.");

  const { data: row, error } = await client
    .from("leads")
    .insert({
      report_id: report.id,
      email: lead.email,
      company: lead.company,
      role: lead.role,
      spend_band: lead.spendBand,
      wants_call: lead.wantsCall,
      price_alerts: lead.priceAlerts,
    })
    .select("id")
    .single();
  if (error || !row) {
    console.error("lead insert failed", { code: error?.code, message: error?.message });
    return fail(500, "Couldn't save your details. Please try again.");
  }

  // 5. Email (best effort).
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const reportUrl = `${siteUrl.replace(/\/$/, "")}/r/${report.slug}`;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  let emailSent = false;
  if (apiKey && from) {
    const email = buildReportEmail(reportUrl, snap.result, lead.wantsCall);
    const sent = await sendEmail(apiKey, { from, to: lead.email, ...email, idempotencyKey: `lead-${row.id}` });
    if (sent.ok) {
      emailSent = true;
      await client.from("leads").update({ email_sent_at: new Date().toISOString() }).eq("id", row.id);
    } else {
      console.error("report email failed", { leadId: row.id, reason: sent.reason, status: sent.status });
    }
  }

  return Response.json({ slug: report.slug, emailSent }, { status: 201 });
}
