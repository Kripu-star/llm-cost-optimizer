import { describe, expect, it } from "vitest";
import { analyzeWorkload } from "@/lib/engine/analyze";
import { assumptionsSchema, DEFAULT_ASSUMPTIONS } from "@/lib/engine/assumptions";
import type { ReportResult } from "@/lib/engine/types";
import { buildSnapshot, newSlug, SLUG_PATTERN } from "@/lib/report/build";
import { leverTotals, monthlySavings, savingsBand } from "@/lib/report/summary";
import { BIG, CATALOG, TIERS, line } from "../engine/fixtures";

/** A result with chosen totals; only the fields savingsBand reads matter. */
function resultWith(current: number, optimized: number): ReportResult {
  return { lines: [], currentMonthly: current, optimizedMonthly: optimized, annualSavings: 0, meterlineExtraMonthly: 0 };
}

describe("savingsBand", () => {
  it("is 'large' (offer Meterline) only above $1,000/month saved", () => {
    expect(savingsBand(resultWith(5000, 3999))).toBe("large");
    expect(savingsBand(resultWith(5000, 4000))).toBe("medium"); // exactly $1,000 is not "over"
  });

  it("is 'small' (say so honestly) below $50/month saved, including no saving at all", () => {
    expect(savingsBand(resultWith(100, 51))).toBe("small");
    expect(savingsBand(resultWith(40, 40))).toBe("small");
    expect(savingsBand(resultWith(100, 50))).toBe("medium");
  });
});

describe("leverTotals", () => {
  it("splits model-change savings into downgrade vs routing and adds up to the total saving", () => {
    const lines = [
      line({ id: "a", quality: "cheapest", cachedPrefixShare: 0.5, batchableShare: 0.5 }), // downgrade wins
      line({ id: "b", quality: "frontier", cachedPrefixShare: 0.5, batchableShare: 0.5 }), // routing wins
    ];
    const result = analyzeWorkload(lines, CATALOG, TIERS, { routingEasyShare: 0.3, cacheHitRate: 0.7 });
    const totals = leverTotals(result);

    expect(result.lines.map((l) => l.savings.modelChangeKind)).toEqual(["downgrade", "routing"]);
    expect(totals.downgrade).toBeCloseTo(result.lines[0]!.savings.modelChange, 10);
    expect(totals.routing).toBeCloseTo(result.lines[1]!.savings.modelChange, 10);
    const sum = totals.downgrade + totals.routing + totals.caching + totals.batch;
    expect(sum).toBeCloseTo(monthlySavings(result), 10);
  });
});

describe("buildSnapshot", () => {
  it("re-runs the engine on the inputs and records names and the oldest price date", () => {
    const workload = [line({ quality: "cheapest" })];
    const snap = buildSnapshot(workload, DEFAULT_ASSUMPTIONS, CATALOG, TIERS)!;
    expect(snap.result).toEqual(analyzeWorkload(workload, CATALOG, TIERS, DEFAULT_ASSUMPTIONS));
    expect(snap.modelNames.big).toBe(BIG.displayName);
    expect(snap.catalogCheckedOn).toBe("2026-01-01");
  });

  it("refuses a workload that names a model not in the catalog", () => {
    expect(buildSnapshot([line({ modelId: "made-up-model" })], DEFAULT_ASSUMPTIONS, CATALOG, TIERS)).toBeNull();
  });
});

describe("newSlug", () => {
  it("makes 10-character alphanumeric slugs that differ each time", () => {
    const a = newSlug();
    expect(a).toMatch(SLUG_PATTERN);
    expect(newSlug()).not.toBe(a);
  });

  it("skips biased bytes (248-255) instead of folding them into the alphabet", () => {
    // First fill: all 255 (rejected). Second fill: all 0 → "0".
    let call = 0;
    const slug = newSlug((b) => b.fill(call++ === 0 ? 255 : 0));
    expect(slug).toBe("0000000000");
  });
});

describe("assumptionsSchema", () => {
  it("accepts the defaults and rejects shares outside 0–100%", () => {
    expect(assumptionsSchema.safeParse(DEFAULT_ASSUMPTIONS).success).toBe(true);
    expect(assumptionsSchema.safeParse({ routingEasyShare: 1.2, cacheHitRate: 0.7 }).success).toBe(false);
    expect(assumptionsSchema.safeParse({ routingEasyShare: 0.3, cacheHitRate: -0.1 }).success).toBe(false);
  });
});
