/**
 * Core types for the cost engine.
 *
 * Rule for everything under src/lib/engine: pure functions only.
 * No network, no database, no Date.now(), no randomness. Same input in,
 * same numbers out. That is what makes the engine testable and explainable.
 */

/** The six task types from the brief. Used to look up quality tiers. */
export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

/** The user's quality requirement for one workload line. */
export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

/**
 * Quality tier of a model *for a given task type*.
 * 1 = frontier, 2 = good enough, 3 = works but cheapest.
 * A model with no tier for a task type is never recommended for it.
 */
export type Tier = 1 | 2 | 3;

/** Size class inside one provider's lineup (flagship / mid / small). */
export type SizeClass = "flagship" | "mid" | "small";

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "open_weight",
] as const;
export type Provider = (typeof PROVIDERS)[number];

/**
 * One model's published prices. All prices are USD per 1M tokens.
 * Optional fields are optional because not every provider offers that
 * lever; the engine must treat a missing price as "lever not available",
 * never as zero.
 */
export interface ModelPrice {
  id: string;
  provider: Provider;
  displayName: string;
  sizeClass: SizeClass;
  inputPerM: number;
  outputPerM: number;
  /** Price to write a prefix into the cache (some providers charge a premium). */
  cacheWritePerM?: number;
  /** Price to read a cached prefix. */
  cacheReadPerM?: number;
  /** Batch prices, if the provider has a batch API. */
  batchInputPerM?: number;
  batchOutputPerM?: number;
  /** True only if the provider documents that cache discounts apply to batch requests too. */
  cacheStacksWithBatch: boolean;
  /** Official pricing page this entry was copied from (must match PRICING_SOURCES.md). */
  sourceUrl: string;
  /** Date the price was checked, YYYY-MM-DD. */
  checkedOn: string;
}

/** Model id -> tier, for one task type. */
export type TierTable = Record<TaskType, Record<string, Tier>>;

/** One line of a user's workload (e.g. "support bot on model X"). */
export interface WorkloadLine {
  /** Client-side id so the form can add/remove lines; not used in the math. */
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** Share of input tokens that is a repeated prefix, 0..1. */
  cachedPrefixShare: number;
  /** Share of requests that can wait up to 24h, 0..1. */
  batchableShare: number;
  /** User already caches the prefix: price the baseline with caching, so it isn't claimed as a saving. */
  alreadyCaching: boolean;
  /** User already sends the batchable share through a batch API. */
  alreadyBatching: boolean;
}

/**
 * Assumptions the engine needs but the user's workload doesn't contain.
 * Shown on the results page with their reason, and editable by the user.
 */
export interface Assumptions {
  /** Share of requests (0..1) that are "easy" enough to route to a small model. */
  routingEasyShare: number;
  /** Share of cached-prefix reads (0..1) that hit a warm cache; the rest pay the cache-write price. */
  cacheHitRate: number;
}

/** Savings the engine attributes to each step, USD per month. */
export interface LeverSavings {
  /** Downgrade or routing, whichever was cheaper (never both on the same traffic). */
  modelChange: number;
  /** Which of the two model-change options won, for the explanation text. */
  modelChangeKind: "downgrade" | "routing" | "none";
  caching: number;
  batch: number;
}

/** Engine output for one workload line. */
export interface LineResult {
  lineId: string;
  currentModelId: string;
  recommendedModelId: string;
  /** Baseline: list price on the current model, with only the discounts the user already uses. */
  currentMonthly: number;
  /** After all self-serve levers. */
  optimizedMonthly: number;
  savings: LeverSavings;
  /** One-sentence, human-readable reason for the recommendation. */
  reason: string;
  /** Up to three cheapest eligible models, for the comparison table. */
  alternatives: Array<{ modelId: string; tier: Tier; monthly: number }>;
}

/** Engine output for a whole workload. */
export interface ReportResult {
  lines: LineResult[];
  currentMonthly: number;
  optimizedMonthly: number;
  annualSavings: number;
  /** Extra saving if the optimized spend ran on Meterline's committed capacity. */
  meterlineExtraMonthly: number;
}
