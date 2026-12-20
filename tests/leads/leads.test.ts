import { describe, expect, it, vi } from "vitest";
import { analyzeWorkload } from "@/lib/engine/analyze";
import { DEFAULT_ASSUMPTIONS } from "@/lib/engine/assumptions";
import type { ReportResult } from "@/lib/engine/types";
import { buildReportEmail, escapeHtml } from "@/lib/email/reportEmail";
import { sendEmail } from "@/lib/email/resend";
import { leadRequestSchema } from "@/lib/leads/schema";
import { CATALOG, TIERS, line } from "../engine/fixtures";

const base = {
  workload: [line()],
  assumptions: DEFAULT_ASSUMPTIONS,
  source: "manual" as const,
};

describe("leadRequestSchema", () => {
  it("accepts an email alone and turns empty optional fields into null", () => {
    const r = leadRequestSchema.parse({ ...base, email: "  dev@example.com ", company: "  ", role: "" });
    expect(r.email).toBe("dev@example.com");
    expect(r.company).toBeNull();
    expect(r.role).toBeNull();
    expect(r.spendBand).toBeNull();
    expect(r.wantsCall).toBe(false);
    expect(r.website).toBe("");
  });

  it("rejects a bad email, an unknown spend band and over-long fields", () => {
    expect(leadRequestSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
    expect(leadRequestSchema.safeParse({ ...base, email: "a@b.co", spendBand: "a_lot" }).success).toBe(false);
    expect(leadRequestSchema.safeParse({ ...base, email: "a@b.co", company: "x".repeat(101) }).success).toBe(false);
  });
});

function result(current: number, optimized: number): ReportResult {
  return { lines: [], currentMonthly: current, optimizedMonthly: optimized, annualSavings: (current - optimized) * 12, meterlineExtraMonthly: 0 };
}

describe("buildReportEmail", () => {
  it("leads with the annual saving and links to the report", () => {
    const e = buildReportEmail("https://example.com/r/abc123DEF4", result(2000, 500), false);
    expect(e.subject).toBe("You could save $18,000 a year on LLM APIs");
    expect(e.text).toContain("https://example.com/r/abc123DEF4");
    expect(e.html).toContain('href="https://example.com/r/abc123DEF4"');
    expect(e.text).not.toContain("Meterline will be in touch");
  });

  it("is honest when there is little to save, and mentions the call only if asked", () => {
    const e = buildReportEmail("https://example.com/r/x", result(40, 30), true);
    expect(e.subject).toBe("Your LLM setup is already efficient");
    expect(e.text).toContain("Meterline will be in touch");
  });

  it("uses real engine output without crashing", () => {
    const r = analyzeWorkload([line({ quality: "cheapest" })], CATALOG, TIERS, DEFAULT_ASSUMPTIONS);
    expect(buildReportEmail("https://example.com/r/y", r, false).html).toContain("<h1");
  });

  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
});

describe("sendEmail", () => {
  const msg = { from: "Reports <r@example.com>", to: "dev@example.com", subject: "s", html: "<p>h</p>", text: "t", idempotencyKey: "lead-1" };

  it("posts to Resend with the key in the header and an idempotency key", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ id: "email_1" }));
    const r = await sendEmail("re_test", msg, { fetchImpl });
    expect(r).toEqual({ ok: true, id: "email_1" });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer re_test");
    expect(headers["Idempotency-Key"]).toBe("lead-1");
    expect(JSON.parse(init.body as string)).toMatchObject({ to: "dev@example.com", subject: "s" });
  });

  it("reports a rejected send and a network failure instead of throwing", async () => {
    expect(await sendEmail("k", msg, { fetchImpl: async () => new Response("no", { status: 403 }) })).toEqual({ ok: false, reason: "rejected", status: 403 });
    expect(await sendEmail("k", msg, { fetchImpl: async () => { throw new TypeError("fetch failed"); } })).toEqual({ ok: false, reason: "network" });
  });
});
