import { TASK_TYPES, type Tier, type TierTable } from "@/lib/engine/types";
import { LEADERBOARD, scoreTier } from "@/lib/catalog/leaderboard";

/**
 * Quality tier of each model per task type (1 = frontier, 2 = good enough,
 * 3 = cheapest that works). A model missing from a task type is never
 * recommended for it. Every placement, and the rule behind it, is in
 * MODEL_TIERS.md with the pages it comes from (checked 2026-12-21).
 *
 * Two sources must agree. The final tier is the LOWER of:
 * 1. PROVIDER_TIERS below: how the provider itself positions the model, and
 * 2. the tier its public leaderboard score supports (see leaderboard.ts).
 *
 * Rules for PROVIDER_TIERS:
 * - Flagship / most capable = 1, balanced / everyday = 2,
 *   high-volume / cost-efficient = 3.
 * - A second-best model is tier 1 only for the tasks its provider names it for
 *   (Opus: agentic coding; Gemini Neon: software engineering); tier 2 elsewhere.
 * - Mistral, DeepSeek and Together models are capped at tier 2.
 * - Tier 3 models are listed for code generation or agentic work only if their
 *   provider names that use; otherwise only for chat, classification,
 *   summarisation and RAG.
 * Which task types a model is listed for always comes from the provider.
 */
export const PROVIDER_TIERS: TierTable = {
  chat: {
    "gpt-6.3-astra": 1,
    "gpt-6.2-sol": 2,
    "gpt-6.1-terra": 3,
    "gpt-6-luna": 3,
    "claude-fable-5-2": 1,
    "claude-opus-5-5": 2,
    "claude-sonnet-5-5": 2,
    "claude-haiku-5-5": 3,
    "gemini-4-carbon": 1,
    "gemini-4-neon": 2,
    "gemini-3.8-flash": 3,
    "gemini-3.5-flash-lite": 3,
    "mistral-large-4": 2,
    "mistral-5-flash": 2,
    "mistral-5-nano": 3,
    "deepseek-v4-pro": 2,
    "deepseek-flash": 3,
    "together/kimi-k3.1-pro": 2,
    "together/glm-5.3": 2,
    "together/glm-5.3-flash": 3,
  },
  classification_extraction: {
    "gpt-6.3-astra": 1,
    "gpt-6.2-sol": 2,
    "gpt-6.1-terra": 3,
    "gpt-6-luna": 3,
    "claude-fable-5-2": 1,
    "claude-opus-5-5": 2,
    "claude-sonnet-5-5": 2,
    "claude-haiku-5-5": 3,
    "gemini-4-carbon": 1,
    "gemini-4-neon": 2,
    "gemini-3.8-flash": 3,
    "gemini-3.5-flash-lite": 3,
    "mistral-large-4": 2,
    "mistral-5-flash": 2,
    "mistral-5-nano": 3,
    "deepseek-v4-pro": 2,
    "deepseek-flash": 3,
    "together/kimi-k3.1-pro": 2,
    "together/glm-5.3": 2,
    "together/glm-5.3-flash": 3,
  },
  summarisation: {
    "gpt-6.3-astra": 1,
    "gpt-6.2-sol": 2,
    "gpt-6.1-terra": 3,
    "gpt-6-luna": 3,
    "claude-fable-5-2": 1,
    "claude-opus-5-5": 2,
    "claude-sonnet-5-5": 2,
    "claude-haiku-5-5": 3,
    "gemini-4-carbon": 1,
    "gemini-4-neon": 2,
    "gemini-3.8-flash": 3,
    "gemini-3.5-flash-lite": 3,
    "mistral-large-4": 2,
    "mistral-5-flash": 2,
    "mistral-5-nano": 3,
    "deepseek-v4-pro": 2,
    "deepseek-flash": 3,
    "together/kimi-k3.1-pro": 2,
    "together/glm-5.3": 2,
    "together/glm-5.3-flash": 3,
  },
  code_generation: {
    "gpt-6.3-astra": 1,
    "gpt-6.2-sol": 2,
    // gpt-6.1-terra and gpt-6-luna: OpenAI doesn't name coding for them.
    "claude-fable-5-2": 1,
    "claude-opus-5-5": 1,
    "claude-sonnet-5-5": 2,
    // claude-haiku-5-5: Anthropic names classification, extraction, routing.
    "gemini-4-carbon": 1,
    "gemini-4-neon": 1,
    "gemini-3.8-flash": 3,
    // gemini-3.5-flash-lite: Google names agentic workflows and extraction, not coding.
    "mistral-large-4": 2,
    "mistral-5-flash": 2,
    // mistral-5-nano: Mistral names reasoning and agentic tasks, not coding.
    "deepseek-v4-pro": 2,
    // deepseek-flash: DeepSeek names agent capabilities, not coding.
    "together/kimi-k3.1-pro": 2,
    "together/glm-5.3": 2,
    "together/glm-5.3-flash": 3,
  },
  rag_qa: {
    "gpt-6.3-astra": 1,
    "gpt-6.2-sol": 2,
    "gpt-6.1-terra": 3,
    "gpt-6-luna": 3,
    "claude-fable-5-2": 1,
    "claude-opus-5-5": 2,
    "claude-sonnet-5-5": 2,
    "claude-haiku-5-5": 3,
    "gemini-4-carbon": 1,
    "gemini-4-neon": 2,
    "gemini-3.8-flash": 3,
    "gemini-3.5-flash-lite": 3,
    "mistral-large-4": 2,
    "mistral-5-flash": 2,
    "mistral-5-nano": 3,
    "deepseek-v4-pro": 2,
    "deepseek-flash": 3,
    "together/kimi-k3.1-pro": 2,
    "together/glm-5.3": 2,
    "together/glm-5.3-flash": 3,
  },
  agentic: {
    "gpt-6.3-astra": 1,
    "gpt-6.2-sol": 2,
    "gpt-6.1-terra": 3, // OpenAI names precise computer use.
    // gpt-6-luna: OpenAI names focused, high-volume tasks, not agents.
    "claude-fable-5-2": 1,
    "claude-opus-5-5": 1,
    "claude-sonnet-5-5": 2,
    // claude-haiku-5-5: Anthropic names classification, extraction, routing.
    "gemini-4-carbon": 1,
    "gemini-4-neon": 2,
    "gemini-3.8-flash": 3,
    "gemini-3.5-flash-lite": 3, // Google names high-volume agentic workflows.
    "mistral-large-4": 2,
    "mistral-5-flash": 2,
    "mistral-5-nano": 3, // Mistral names agentic tasks.
    "deepseek-v4-pro": 2,
    "deepseek-flash": 3, // DeepSeek names agent capabilities.
    "together/kimi-k3.1-pro": 2,
    "together/glm-5.3": 2,
    "together/glm-5.3-flash": 3,
  },
};

/** Lower of the provider tier and the leaderboard tier (a higher number is a lower tier). */
export function combineTiers(
  providerTiers: TierTable,
  scores: Readonly<Record<string, number | null>>,
): TierTable {
  const known = Object.values(scores).filter((s): s is number => s !== null);
  const best = Math.max(...known);
  const out = {} as TierTable;
  for (const task of TASK_TYPES) {
    out[task] = {};
    for (const [modelId, providerTier] of Object.entries(providerTiers[task])) {
      out[task][modelId] = Math.max(providerTier, scoreTier(scores[modelId], best)) as Tier;
    }
  }
  return out;
}

export const TIERS: TierTable = combineTiers(PROVIDER_TIERS, LEADERBOARD.scores);
