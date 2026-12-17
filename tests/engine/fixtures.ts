import type { ModelPrice, TierTable, WorkloadLine } from "@/lib/engine/types";

/**
 * MADE-UP prices for tests only. Round numbers so every expected value can be
 * checked by hand. They are not real prices and are never used by the app.
 */
const fake = { sourceUrl: "https://example.com/test-fixture", checkedOn: "2026-01-01" };

export const BIG: ModelPrice = {
  ...fake, id: "big", provider: "openai", displayName: "Big", sizeClass: "flagship",
  inputPerM: 10, outputPerM: 40, cacheWritePerM: 12.5, cacheReadPerM: 1,
  batchInputPerM: 5, batchOutputPerM: 20, cacheStacksWithBatch: true,
};

export const MID: ModelPrice = {
  ...fake, id: "mid", provider: "openai", displayName: "Mid", sizeClass: "mid",
  inputPerM: 2, outputPerM: 8, cacheWritePerM: 2.5, cacheReadPerM: 0.2,
  batchInputPerM: 1, batchOutputPerM: 4, cacheStacksWithBatch: true,
};

/** No cache-write premium and no batch API. */
export const SMALL: ModelPrice = {
  ...fake, id: "small", provider: "openai", displayName: "Small", sizeClass: "small",
  inputPerM: 0.5, outputPerM: 2, cacheReadPerM: 0.05, cacheStacksWithBatch: false,
};

/** Offers both caching and batch, but the two discounts don't combine. */
export const NOSTACK: ModelPrice = {
  ...fake, id: "nostack", provider: "google", displayName: "NoStack", sizeClass: "mid",
  inputPerM: 4, outputPerM: 16, cacheReadPerM: 0.4, batchInputPerM: 2, batchOutputPerM: 8,
  cacheStacksWithBatch: false,
};

export const CATALOG: readonly ModelPrice[] = [BIG, MID, SMALL, NOSTACK];

export const TIERS: TierTable = {
  chat: { big: 1, mid: 2, small: 3 },
  classification_extraction: { big: 1, mid: 1, small: 2 },
  summarisation: {},
  code_generation: { big: 1 },
  rag_qa: {},
  agentic: {},
};

/** 1,000 requests/month, 2,000 in / 500 out, no caching or batch. On BIG this costs exactly $40. */
export function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "test line",
    modelId: "big",
    requestsPerMonth: 1000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "frontier",
    cachedPrefixShare: 0,
    batchableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  };
}
