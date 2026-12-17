import { describe, expect, it } from "vitest";
import { monthlyCost, requestCost } from "@/lib/engine/pricing";
import { BIG, NOSTACK, SMALL, line } from "./fixtures";

const noDiscounts = { cache: false, batch: false };

describe("requestCost", () => {
  it("prices input and output tokens per 1M", () => {
    // 2000 × $10/M + 500 × $40/M = $0.02 + $0.02
    const cost = requestCost(BIG, { inputTokens: 2000, outputTokens: 500, cachedPrefixShare: 0 }, noDiscounts, 1);
    expect(cost).toBeCloseTo(0.04, 10);
  });

  it("prices cache hits at the read price and misses at the write price", () => {
    // Prefix 1000 tokens: 80% × $1 + 20% × $12.5 = $3.30/M. Other 1000 tokens at $10/M.
    // (1000 × 3.3 + 1000 × 10) / 1M = 0.0133
    const cost = requestCost(
      BIG,
      { inputTokens: 2000, outputTokens: 0, cachedPrefixShare: 0.5 },
      { cache: true, batch: false },
      0.8,
    );
    expect(cost).toBeCloseTo(0.0133, 10);
  });

  it("ignores a discount the model doesn't offer instead of treating it as free", () => {
    const shape = { inputTokens: 2000, outputTokens: 500, cachedPrefixShare: 0 };
    // SMALL has no batch API, so asking for batch changes nothing.
    expect(requestCost(SMALL, shape, { cache: false, batch: true }, 1)).toBe(
      requestCost(SMALL, shape, noDiscounts, 1),
    );
  });

  it("uses the cheaper single discount when cache and batch don't stack", () => {
    const shape = { inputTokens: 2000, outputTokens: 500, cachedPrefixShare: 0.5 };
    const cacheOnly = requestCost(NOSTACK, shape, { cache: true, batch: false }, 1);
    const batchOnly = requestCost(NOSTACK, shape, { cache: false, batch: true }, 1);
    const both = requestCost(NOSTACK, shape, { cache: true, batch: true }, 1);
    expect(both).toBe(Math.min(cacheOnly, batchOnly));
  });
});

describe("monthlyCost", () => {
  it("applies batch prices only to the batchable share", () => {
    // 1000 req: half at $0.04, half at batch $0.02 → $20 + $10
    const cost = monthlyCost(BIG, line({ batchableShare: 0.5 }), { cache: false, batch: true }, 1);
    expect(cost).toBeCloseTo(30, 10);
  });
});
