import type { ModelPrice, WorkloadLine } from "./types";

/** Prices are quoted per 1M tokens. */
const TOKENS_PER_PRICE_UNIT = 1_000_000;

/** Which discounts are switched on when pricing a request. */
export interface PricingFlags {
  cache: boolean;
  batch: boolean;
}

/** The token shape of one request. */
export interface RequestShape {
  inputTokens: number;
  outputTokens: number;
  /** Share of input tokens that is a repeated prefix (0..1). */
  cachedPrefixShare: number;
}

/**
 * Cost of ONE request on `model`, in USD.
 *
 * A flag only takes effect if the model actually offers that discount:
 * a model with no cache price is priced without caching, never at $0.
 */
export function requestCost(
  model: ModelPrice,
  shape: RequestShape,
  flags: PricingFlags,
  cacheHitRate: number,
): number {
  const canBatch =
    flags.batch && model.batchInputPerM !== undefined && model.batchOutputPerM !== undefined;
  const canCache = flags.cache && model.cacheReadPerM !== undefined;

  // If the provider doesn't combine the two discounts, a batched request can
  // use one or the other. Assume the cheaper one is used.
  if (canBatch && canCache && !model.cacheStacksWithBatch) {
    return Math.min(
      requestCost(model, shape, { cache: true, batch: false }, cacheHitRate),
      requestCost(model, shape, { cache: false, batch: true }, cacheHitRate),
    );
  }

  const inputPrice = canBatch ? model.batchInputPerM! : model.inputPerM;
  const outputPrice = canBatch ? model.batchOutputPerM! : model.outputPerM;

  let inputCost: number;
  if (canCache) {
    // Where batch and caching stack, apply the batch discount to cache prices
    // in the same proportion as to normal input.
    const batchScale = canBatch ? inputPrice / model.inputPerM : 1;
    const readPrice = model.cacheReadPerM! * batchScale;
    // No separate write price listed means writes cost the normal input price.
    const writePrice = (model.cacheWritePerM ?? model.inputPerM) * batchScale;

    const prefixTokens = shape.inputTokens * shape.cachedPrefixShare;
    const otherTokens = shape.inputTokens - prefixTokens;
    // Cache hits pay the read price; misses pay to write the prefix again.
    const prefixPrice = cacheHitRate * readPrice + (1 - cacheHitRate) * writePrice;
    inputCost = otherTokens * inputPrice + prefixTokens * prefixPrice;
  } else {
    inputCost = shape.inputTokens * inputPrice;
  }

  return (inputCost + shape.outputTokens * outputPrice) / TOKENS_PER_PRICE_UNIT;
}

/**
 * Monthly cost of a whole workload line on one model, in USD.
 * With batch on, only the batchable share of requests gets batch prices.
 */
export function monthlyCost(
  model: ModelPrice,
  line: WorkloadLine,
  flags: PricingFlags,
  cacheHitRate: number,
): number {
  const shape: RequestShape = {
    inputTokens: line.avgInputTokens,
    outputTokens: line.avgOutputTokens,
    cachedPrefixShare: line.cachedPrefixShare,
  };
  const batchShare = flags.batch ? line.batchableShare : 0;
  const normal = requestCost(model, shape, { cache: flags.cache, batch: false }, cacheHitRate);
  const batched = requestCost(model, shape, { cache: flags.cache, batch: true }, cacheHitRate);
  return line.requestsPerMonth * ((1 - batchShare) * normal + batchShare * batched);
}
