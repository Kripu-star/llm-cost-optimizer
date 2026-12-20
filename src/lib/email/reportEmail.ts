import type { ReportResult } from "@/lib/engine/types";
import { formatUsd } from "@/lib/report/format";
import { monthlySavings, savingsBand } from "@/lib/report/summary";

/**
 * The transactional email: a link to the saved report and its headline numbers.
 * Nothing the user typed (email, company, role) is put into the email body,
 * so there is nothing user-controlled to escape or abuse.
 */
export function buildReportEmail(reportUrl: string, result: ReportResult, wantsCall: boolean) {
  const saved = monthlySavings(result);
  const band = savingsBand(result);
  const headline =
    band === "small"
      ? "Your LLM setup is already efficient"
      : `You could save ${formatUsd(result.annualSavings)} a year on LLM APIs`;
  const summary =
    band === "small"
      ? `We found less than ${formatUsd(50)} a month to save, so we won't pretend otherwise. We'll let you know if prices change for your stack.`
      : `Today: ${formatUsd(result.currentMonthly)}/month. Optimised: ${formatUsd(result.optimizedMonthly)}/month. That's ${formatUsd(saved)} a month.`;
  const callLine = wantsCall ? "Meterline will be in touch about a call, as you asked." : "";

  const text = [headline, "", summary, callLine, "", `Your full report: ${reportUrl}`, "", "You got this email because you asked for your report on LLM Cost Optimizer."]
    .filter((l, i, all) => !(l === "" && all[i - 1] === ""))
    .join("\n");

  const url = escapeHtml(reportUrl);
  const html = `<!doctype html>
<html><body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#18181b;max-width:560px;margin:0 auto;padding:24px">
<h1 style="font-size:22px;margin:0 0 12px">${escapeHtml(headline)}</h1>
<p style="margin:0 0 12px">${escapeHtml(summary)}</p>
${callLine ? `<p style="margin:0 0 12px">${escapeHtml(callLine)}</p>` : ""}
<p style="margin:24px 0"><a href="${url}" style="background:#047857;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">Open your report</a></p>
<p style="font-size:13px;color:#52525b">Or copy this link: ${url}</p>
<p style="font-size:13px;color:#52525b">You got this email because you asked for your report on LLM Cost Optimizer.</p>
</body></html>`;

  return { subject: headline, text, html };
}

/** Escape the five HTML-special characters. Used for every value placed in the HTML. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
