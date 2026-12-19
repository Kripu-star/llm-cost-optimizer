import { describe, expect, it } from "vitest";
import { METERLINE_DISCOUNT, analyzeLine, analyzeWorkload } from "@/lib/engine/analyze";
import { monthlyCost } from "@/lib/engine/pricing";
import type { Assumptions } from "@/lib/engine/types";
import { BIG, CATALOG, SMALL, TIERS, line } from "./fixtures";

// Explicit values for tests. The app's defaults are chosen separately and shown to users.
const noRouting: Assumptions = { routingEasyShare: 0, cacheHitRate: 1 };

describe("analyzeLine", () => {
  it("computes the baseline and finds nothing to save on an efficient line", () => {
    // BIG is the only tier-1 chat model, no prefix, nothing batchable.
    const r = analyzeLine(line(), CATALOG, TIERS, noRouting);
    expect(r.currentMonthly).toBeCloseTo(40, 10);
    expect(r.optimizedMonthly).toBeCloseTo(40, 10);
    expect(r.savings.modelChangeKind).toBe("none");
    expect(r.reason).toContain("already the cheapest");
  });

  it("only recommends models whose tier meets the quality requirement", () => {
    // Chat tiers: big=1, mid=2, small=3.
    expect(analyzeLine(line({ quality: "good_enough" }), CATALOG, TIERS, noRouting).recommendedModelId).toBe("mid");
    expect(analyzeLine(line({ quality: "cheapest" }), CATALOG, TIERS, noRouting).recommendedModelId).toBe("small");
    // NOSTACK has no chat tier at all, so it is never recommended, even though it is cheaper than BIG.
    const alts = analyzeLine(line({ quality: "cheapest" }), CATALOG, TIERS, noRouting).alternatives;
    expect(alts.map((a) => a.modelId)).not.toContain("nostack");
  });

  it("does not double-count: caching is priced on the recommended model, and levers add up to the total", () => {
    const l = line({ quality: "cheapest", cachedPrefixShare: 0.5 });
    const r = analyzeLine(l, CATALOG, TIERS, noRouting);
    expect(r.recommendedModelId).toBe("small");

    // Caching saving must be what caching saves on SMALL, not on BIG.
    const smallNoCache = monthlyCost(SMALL, l, { cache: false, batch: false }, 1);
    const smallCache = monthlyCost(SMALL, l, { cache: true, batch: false }, 1);
    expect(r.savings.caching).toBeCloseTo(smallNoCache - smallCache, 10);

    // The lever savings add up exactly to the total saving.
    const sum = r.savings.modelChange + r.savings.caching + r.savings.batch;
    expect(sum).toBeCloseTo(r.currentMonthly - r.optimizedMonthly, 10);

    // A naive calculator that prices caching on the OLD model would claim more than is real.
    const bigNoCache = monthlyCost(BIG, l, { cache: false, batch: false }, 1);
    const bigCache = monthlyCost(BIG, l, { cache: true, batch: false }, 1);
    const naive = r.savings.modelChange + (bigNoCache - bigCache);
    expect(naive).toBeGreaterThan(r.currentMonthly - r.optimizedMonthly);
  });

  it("does not claim caching or batch savings the user already gets", () => {
    const l = line({ cachedPrefixShare: 0.5, batchableShare: 0.5, alreadyCaching: true, alreadyBatching: true });
    const r = analyzeLine(l, CATALOG, TIERS, noRouting);
    expect(r.savings.caching).toBe(0);
    expect(r.savings.batch).toBe(0);
    // Baseline is priced with the discounts already applied.
    expect(r.currentMonthly).toBeCloseTo(monthlyCost(BIG, l, { cache: true, batch: true }, 1), 10);
  });

  it("applies batch pricing to the batchable share only", () => {
    // Half of 1000 requests move from $0.04 to $0.02 each: saves $10.
    const r = analyzeLine(line({ batchableShare: 0.5 }), CATALOG, TIERS, noRouting);
    expect(r.savings.batch).toBeCloseTo(10, 10);
  });

  it("routes the assumed easy share to a small model when the user must stay frontier", () => {
    // 70% stays on BIG ($40 × 0.7 = $28); 30% goes to SMALL ($2 × 0.3 = $0.60).
    const r = analyzeLine(line(), CATALOG, TIERS, { routingEasyShare: 0.3, cacheHitRate: 1 });
    expect(r.savings.modelChangeKind).toBe("routing");
    expect(r.recommendedModelId).toBe("small");
    expect(r.optimizedMonthly).toBeCloseTo(28.6, 10);
    expect(r.savings.modelChange).toBeCloseTo(11.4, 10);
  });

  it("never reports a negative saving when caching would cost more", () => {
    // Whole input is prefix, but every read misses: writes at $12.5/M beat normal $10/M, so don't cache.
    const r = analyzeLine(line({ cachedPrefixShare: 1 }), CATALOG, TIERS, { routingEasyShare: 0, cacheHitRate: 0 });
    expect(r.savings.caching).toBe(0);
    expect(r.optimizedMonthly).toBeLessThanOrEqual(r.currentMonthly);
  });

  it("recommends the cheapest model AFTER caching and batch, matching the comparison table", () => {
    // LISTCHEAP is cheaper at list price but has no discounts; DISCOUNTED costs a bit
    // more at list price but halves with batch. With everything batchable, DISCOUNTED wins.
    const LISTCHEAP = { ...SMALL, id: "listcheap", inputPerM: 1, outputPerM: 4 };
    const DISCOUNTED = { ...SMALL, id: "discounted", inputPerM: 1.2, outputPerM: 4.8, batchInputPerM: 0.6, batchOutputPerM: 2.4 };
    const catalog = [BIG, LISTCHEAP, DISCOUNTED];
    const tiers = { ...TIERS, chat: { big: 1, listcheap: 3, discounted: 3 } as const };
    const r = analyzeLine(line({ quality: "cheapest", batchableShare: 1 }), catalog, tiers, noRouting);

    expect(r.recommendedModelId).toBe("discounted");
    expect(r.alternatives[0]!.modelId).toBe("discounted");
    expect(r.optimizedMonthly).toBeCloseTo(r.alternatives[0]!.monthly, 10);
    // Still no double-counting, and every lever saving is non-negative.
    const s = r.savings;
    expect(s.modelChange + s.caching + s.batch).toBeCloseTo(r.currentMonthly - r.optimizedMonthly, 10);
    expect(Math.min(s.modelChange, s.caching, s.batch)).toBeGreaterThanOrEqual(0);
  });

  it("throws on a model that isn't in the catalog", () => {
    expect(() => analyzeLine(line({ modelId: "nope" }), CATALOG, TIERS, noRouting)).toThrow("Unknown model");
  });
});

describe("analyzeWorkload", () => {
  it("adds up lines, annualises savings and adds Meterline's discount separately", () => {
    const lines = [line({ id: "a" }), line({ id: "b", quality: "cheapest" })];
    const r = analyzeWorkload(lines, CATALOG, TIERS, noRouting);
    expect(r.currentMonthly).toBeCloseTo(80, 10);
    // Line a stays at $40; line b moves to SMALL at $2.
    expect(r.optimizedMonthly).toBeCloseTo(42, 10);
    expect(r.annualSavings).toBeCloseTo((80 - 42) * 12, 10);
    expect(r.meterlineExtraMonthly).toBeCloseTo(42 * METERLINE_DISCOUNT, 10);
  });
});
