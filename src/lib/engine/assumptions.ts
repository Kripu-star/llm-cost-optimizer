import { z } from "zod";
import type { Assumptions } from "./types";

/**
 * Defaults for the two numbers the engine needs but a workload doesn't contain.
 * Both are shown on the results page with their reason and can be edited.
 *
 * - routingEasyShare 30%: assume about a third of requests are short or simple
 *   enough for a small model. A middle value: big enough to matter, small
 *   enough that an engineer who knows their traffic won't call it inflated.
 * - cacheHitRate 70%: caches expire after minutes (5 min on Anthropic, 30 min
 *   on OpenAI), so some prefix reads find a cold cache and pay the write price.
 *   70% allows for gaps between bursts of traffic.
 */
export const DEFAULT_ASSUMPTIONS: Assumptions = {
  routingEasyShare: 0.3,
  cacheHitRate: 0.7,
};

const share = z.number().min(0, "Must be at least 0%").max(1, "Must be at most 100%");

export const assumptionsSchema = z.object({
  routingEasyShare: share,
  cacheHitRate: share,
}) satisfies z.ZodType<Assumptions>;
