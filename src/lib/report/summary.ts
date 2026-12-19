import type { ReportResult } from "@/lib/engine/types";

/** Above this monthly saving, Meterline is offered prominently (the brief's $1,000). */
export const METERLINE_THRESHOLD_USD = 1000;
/** Below this monthly saving, we say honestly that the setup is already efficient (the brief's $50). */
export const HONEST_THRESHOLD_USD = 50;

export type SavingsBand = "small" | "medium" | "large";

export function monthlySavings(result: ReportResult): number {
  return result.currentMonthly - result.optimizedMonthly;
}

/** Which message the results page leads with. */
export function savingsBand(result: ReportResult): SavingsBand {
  const saved = monthlySavings(result);
  if (saved > METERLINE_THRESHOLD_USD) return "large";
  if (saved < HONEST_THRESHOLD_USD) return "small";
  return "medium";
}

export interface LeverTotals {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
}

/**
 * Monthly savings per lever, summed over all lines, for the chart.
 * Each line's model-change saving goes to downgrade OR routing, whichever the
 * engine chose, so the four totals add up to the total monthly saving.
 */
export function leverTotals(result: ReportResult): LeverTotals {
  const totals: LeverTotals = { downgrade: 0, routing: 0, caching: 0, batch: 0 };
  for (const line of result.lines) {
    const s = line.savings;
    if (s.modelChangeKind === "downgrade") totals.downgrade += s.modelChange;
    if (s.modelChangeKind === "routing") totals.routing += s.modelChange;
    totals.caching += s.caching;
    totals.batch += s.batch;
  }
  return totals;
}
