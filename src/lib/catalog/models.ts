import type { ModelPrice } from "@/lib/engine/types";

/**
 * Price catalog. EVERY entry must be copied from the provider's official
 * pricing page and listed in PRICING_SOURCES.md with the same URL and date.
 * Never fill a number in from memory.
 *
 * Intentionally empty until the prices are checked by hand. Entry shape:
 *
 *   {
 *     id: "<provider model id>",
 *     provider: "anthropic",
 *     displayName: "<name shown in the UI>",
 *     sizeClass: "flagship" | "mid" | "small",
 *     inputPerM: <from pricing page>,
 *     outputPerM: <from pricing page>,
 *     cacheWritePerM: <optional>,
 *     cacheReadPerM: <optional>,
 *     batchInputPerM: <optional>,
 *     batchOutputPerM: <optional>,
 *     cacheStacksWithBatch: <true only if the docs say so>,
 *     sourceUrl: "<official pricing URL>",
 *     checkedOn: "YYYY-MM-DD",
 *   }
 */
export const MODELS: readonly ModelPrice[] = [];
