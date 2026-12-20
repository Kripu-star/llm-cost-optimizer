import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard } from "@/lib/og/card";
import { formatUsd } from "@/lib/report/format";
import { getSavedReport } from "@/lib/report/load";
import { monthlySavings, savingsBand } from "@/lib/report/summary";

export const alt = "Savings found by LLM Cost Optimizer for this workload";
export const size = OG_SIZE;
export const contentType = "image/png";

/**
 * Share card for one report, showing its savings figure: the growth loop's
 * hook. Uses the same cached loader as the page, so it rarely hits the database.
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await getSavedReport(slug);

  if (!report) {
    return new ImageResponse(<OgCard eyebrow="Shared LLM cost report" headline="Report not found" detail="Run your own numbers in under a minute." />, size);
  }

  const r = report.result;
  const card =
    savingsBand(r) === "small"
      ? { headline: "Already efficient", detail: `Spending ${formatUsd(r.currentMonthly)}/month, with less than $50/month left to save.` }
      : {
          headline: `Save ${formatUsd(r.annualSavings)} a year`,
          detail: `${formatUsd(r.currentMonthly)} → ${formatUsd(r.optimizedMonthly)} a month on LLM APIs (${formatUsd(monthlySavings(r))}/month less).`,
        };
  return new ImageResponse(<OgCard eyebrow="Shared LLM cost report" {...card} />, size);
}
