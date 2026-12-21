import type { Tier } from "@/lib/engine/types";

/**
 * Artificial Analysis Intelligence Index (v5.1) score per model, copied from
 * the public leaderboard. null = the model is listed there but has no score
 * on the current index version, so we have no independent evidence for it.
 * Never fill a score in from memory or from a provider's own page: index
 * versions differ (Together quotes GLM-5.3-Flash at 57 on v4.1.1; v5.1 says 26).
 */
export const LEADERBOARD = {
  name: "Artificial Analysis Intelligence Index v5.1",
  url: "https://artificialanalysis.ai/leaderboards/models",
  checkedOn: "2026-12-21",
  scores: {
    "gpt-6.3-astra": 61,
    "gpt-6.2-sol": 54,
    "gpt-6.1-terra": 47,
    "gpt-6-luna": 24,
    "claude-fable-5-2": 62,
    "claude-opus-5-5": 55,
    "claude-sonnet-5-5": 52,
    "claude-haiku-5-5": 34,
    "gemini-4-carbon": 55,
    "gemini-4-neon": 59,
    "gemini-3.8-flash": null,
    "gemini-3.5-flash-lite": null,
    "mistral-large-4": 24,
    "mistral-5-flash": 37,
    "mistral-5-nano": 33,
    "deepseek-v4-pro": null,
    "deepseek-flash": 38, // listed as "DeepSeek V4.1 Flash 1214", the version deepseek-flash serves
    "together/kimi-k3.1-pro": 43,
    "together/glm-5.3": null,
    "together/glm-5.3-flash": 26,
  } as Record<string, number | null>,
} as const;

/** Points below the best score that still count as tier 1 / tier 2. */
export const SCORE_BANDS = { tier1Within: 10, tier2Within: 20 } as const;

/**
 * The tier a leaderboard score supports, measured from the best score among
 * our models (so the bands move with the leaderboard, not a fixed number).
 * No score means no independent evidence, so only tier 3.
 */
export function scoreTier(score: number | null | undefined, best: number): Tier {
  if (score === null || score === undefined) return 3;
  if (score >= best - SCORE_BANDS.tier1Within) return 1;
  if (score >= best - SCORE_BANDS.tier2Within) return 2;
  return 3;
}
