import type { ModelPrice } from "@/lib/engine/types";

/**
 * Price catalog. EVERY entry is copied from the provider's official pricing
 * page and listed in PRICING_SOURCES.md with the same URL and date.
 * Never fill a number in from memory.
 *
 * All prices: USD per 1M tokens, standard (global, short-context) tier.
 * - cacheWritePerM omitted => the provider charges the normal input price to
 *   write the cache (the engine falls back to inputPerM).
 * - batch prices omitted => no batch discount for that model.
 * - cacheStacksWithBatch is true only where the docs say so (or the batch table
 *   lists its own cache price). The engine scales cache prices by the batch
 *   discount in that case, which matches every published batch cache price below.
 *
 * Order matters a little: MODELS[0] is the default model for a new form line.
 */

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://aistudio.google.com/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing/";
const TOGETHER = "https://www.together.ai/pricing";
const CHECKED = "2026-12-19";

export const MODELS: readonly ModelPrice[] = [
  // ── OpenAI ─ cache write = 30m write price; batch table lists cached input, so they stack.
  {
    id: "gpt-6.3-astra", provider: "openai", displayName: "GPT-6.3 Astra", sizeClass: "flagship",
    inputPerM: 8.0, outputPerM: 40.0, cacheWritePerM: 10.0, cacheReadPerM: 0.4,
    batchInputPerM: 4.0, batchOutputPerM: 20.0, cacheStacksWithBatch: true,
    sourceUrl: OPENAI, checkedOn: CHECKED,
  },
  {
    id: "gpt-6.2-sol", provider: "openai", displayName: "GPT-6.2 Sol", sizeClass: "mid",
    inputPerM: 2.0, outputPerM: 10.0, cacheWritePerM: 2.5, cacheReadPerM: 0.1,
    batchInputPerM: 1.0, batchOutputPerM: 5.0, cacheStacksWithBatch: true,
    sourceUrl: OPENAI, checkedOn: CHECKED,
  },
  {
    id: "gpt-6.1-terra", provider: "openai", displayName: "GPT-6.1 Terra", sizeClass: "mid",
    inputPerM: 1.0, outputPerM: 5.0, cacheWritePerM: 1.25, cacheReadPerM: 0.05,
    batchInputPerM: 0.5, batchOutputPerM: 2.5, cacheStacksWithBatch: true,
    sourceUrl: OPENAI, checkedOn: CHECKED,
  },
  {
    id: "gpt-6-luna", provider: "openai", displayName: "GPT-6 Luna", sizeClass: "small",
    inputPerM: 0.1, outputPerM: 0.5, cacheWritePerM: 0.125, cacheReadPerM: 0.01,
    batchInputPerM: 0.05, batchOutputPerM: 0.25, cacheStacksWithBatch: true,
    sourceUrl: OPENAI, checkedOn: CHECKED,
  },

  // ── Anthropic ─ cache write = 5m write price; docs: cache multipliers stack with batch.
  {
    id: "claude-fable-5-2", provider: "anthropic", displayName: "Claude Fable 5.2", sizeClass: "flagship",
    inputPerM: 8, outputPerM: 40, cacheWritePerM: 10, cacheReadPerM: 0.2,
    batchInputPerM: 4, batchOutputPerM: 20, cacheStacksWithBatch: true,
    sourceUrl: ANTHROPIC, checkedOn: CHECKED,
  },
  {
    id: "claude-opus-5-5", provider: "anthropic", displayName: "Claude Opus 5.5", sizeClass: "flagship",
    inputPerM: 4, outputPerM: 20, cacheWritePerM: 5, cacheReadPerM: 0.2,
    batchInputPerM: 2, batchOutputPerM: 10, cacheStacksWithBatch: true,
    sourceUrl: ANTHROPIC, checkedOn: CHECKED,
  },
  {
    id: "claude-sonnet-5-5", provider: "anthropic", displayName: "Claude Sonnet 5.5", sizeClass: "mid",
    inputPerM: 2, outputPerM: 10, cacheWritePerM: 2.5, cacheReadPerM: 0.1,
    batchInputPerM: 1, batchOutputPerM: 5, cacheStacksWithBatch: true,
    sourceUrl: ANTHROPIC, checkedOn: CHECKED,
  },
  {
    // Prompts up to 100k tokens. Above that Haiku 5.5 costs more (see PRICING_SOURCES.md).
    id: "claude-haiku-5-5", provider: "anthropic", displayName: "Claude Haiku 5.5", sizeClass: "small",
    inputPerM: 0.1, outputPerM: 0.5, cacheWritePerM: 0.125, cacheReadPerM: 0.01,
    batchInputPerM: 0.05, batchOutputPerM: 0.25, cacheStacksWithBatch: true,
    sourceUrl: ANTHROPIC, checkedOn: CHECKED,
  },

  // ── Google ─ implicit caching, no write surcharge today; batch tables list their own cache price.
  {
    id: "gemini-4-carbon", provider: "google", displayName: "Gemini Carbon", sizeClass: "flagship",
    inputPerM: 4.0, outputPerM: 20.0, cacheReadPerM: 0.2,
    batchInputPerM: 2.0, batchOutputPerM: 10.0, cacheStacksWithBatch: true,
    sourceUrl: `${GOOGLE}#gemini-4-carbon`, checkedOn: CHECKED,
  },
  {
    id: "gemini-4-neon", provider: "google", displayName: "Gemini Neon", sizeClass: "mid",
    inputPerM: 3.0, outputPerM: 15.0, cacheReadPerM: 0.15,
    batchInputPerM: 1.5, batchOutputPerM: 7.5, cacheStacksWithBatch: true,
    sourceUrl: `${GOOGLE}#gemini-4-neon`, checkedOn: CHECKED,
  },
  {
    // Price through 2026-12-31; doubles on 2027-01-01 (see PRICING_SOURCES.md).
    id: "gemini-3.8-flash", provider: "google", displayName: "Gemini 3.8 Flash", sizeClass: "mid",
    inputPerM: 0.75, outputPerM: 3.75, cacheReadPerM: 0.075,
    batchInputPerM: 0.375, batchOutputPerM: 1.875, cacheStacksWithBatch: true,
    sourceUrl: `${GOOGLE}#gemini-3.8-flash`, checkedOn: CHECKED,
  },
  {
    id: "gemini-3.5-flash-lite", provider: "google", displayName: "Gemini 3.5 Flash-Lite", sizeClass: "small",
    inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: 0.03,
    batchInputPerM: 0.15, batchOutputPerM: 1.25, cacheStacksWithBatch: true,
    sourceUrl: `${GOOGLE}#gemini-3.5-flash-lite`, checkedOn: CHECKED,
  },

  // ── Mistral ─ batch = documented 50% off (computed); stacking with cache not documented.
  {
    id: "mistral-large-4", provider: "mistral", displayName: "Mistral Large 4", sizeClass: "flagship",
    inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07,
    batchInputPerM: 0.35, batchOutputPerM: 1.05, cacheStacksWithBatch: false,
    sourceUrl: MISTRAL, checkedOn: CHECKED,
  },
  {
    id: "mistral-5-flash", provider: "mistral", displayName: "Mistral 5 Flash", sizeClass: "mid",
    inputPerM: 0.21, outputPerM: 0.6, cacheReadPerM: 0.025,
    batchInputPerM: 0.105, batchOutputPerM: 0.3, cacheStacksWithBatch: false,
    sourceUrl: MISTRAL, checkedOn: CHECKED,
  },
  {
    id: "mistral-5-nano", provider: "mistral", displayName: "Mistral 5 Nano", sizeClass: "small",
    inputPerM: 0.105, outputPerM: 0.3, cacheReadPerM: 0.0125,
    batchInputPerM: 0.0525, batchOutputPerM: 0.15, cacheStacksWithBatch: false,
    sourceUrl: MISTRAL, checkedOn: CHECKED,
  },

  // ── DeepSeek ─ peak prices; input = cache miss, cache read = cache hit; no batch API.
  {
    id: "deepseek-v4-pro", provider: "deepseek", displayName: "DeepSeek V4 Pro", sizeClass: "flagship",
    inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044, cacheStacksWithBatch: false,
    sourceUrl: DEEPSEEK, checkedOn: CHECKED,
  },
  {
    id: "deepseek-flash", provider: "deepseek", displayName: "DeepSeek V4.1 Flash", sizeClass: "small",
    inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, cacheStacksWithBatch: false,
    sourceUrl: DEEPSEEK, checkedOn: CHECKED,
  },

  // ── Open-weight on Together AI ─ global serverless prices; no batch discount for these models.
  {
    id: "together/kimi-k3.1-pro", provider: "open_weight", displayName: "Kimi K3.1 Pro (Together)", sizeClass: "flagship",
    inputPerM: 2.0, outputPerM: 10.0, cacheReadPerM: 0.2, cacheStacksWithBatch: false,
    sourceUrl: TOGETHER, checkedOn: CHECKED,
  },
  {
    id: "together/glm-5.3", provider: "open_weight", displayName: "GLM-5.3 (Together)", sizeClass: "mid",
    inputPerM: 1.26, outputPerM: 3.96, cacheReadPerM: 0.234, cacheStacksWithBatch: false,
    sourceUrl: TOGETHER, checkedOn: CHECKED,
  },
  {
    id: "together/glm-5.3-flash", provider: "open_weight", displayName: "GLM-5.3-Flash (Together)", sizeClass: "small",
    inputPerM: 0.15, outputPerM: 0.5, cacheReadPerM: 0.03, cacheStacksWithBatch: false,
    sourceUrl: TOGETHER, checkedOn: CHECKED,
  },
];
