import type { LlmPrices } from "@/lib/guards/cost";
import { MAX_DAILY_CAP_USD } from "@/lib/guards/limits";

export interface IntakeConfig {
  apiKey: string;
  model: string;
  prices: LlmPrices;
  dailyCapUsd: number;
  ipHashSecret: string;
}

/** A positive finite number, or null. */
function positive(value: string | undefined): number | null {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Read intake settings from the environment. Returns null (AI intake OFF,
 * manual form still works) if anything is missing. In particular there is no
 * default price: a wrong price would make the spend cap meaningless.
 * The cap is clamped to the brief's $5 even if the env says more.
 */
export function readIntakeConfig(env: Record<string, string | undefined>): IntakeConfig | null {
  const apiKey = env.LLM_API_KEY;
  const model = env.LLM_MODEL;
  const inputPerM = positive(env.LLM_INPUT_PRICE_PER_M);
  const outputPerM = positive(env.LLM_OUTPUT_PRICE_PER_M);
  const cap = positive(env.LLM_DAILY_CAP_USD);
  const ipHashSecret = env.IP_HASH_SECRET;
  if (!apiKey || !model || !inputPerM || !outputPerM || !cap || !ipHashSecret) return null;
  return {
    apiKey,
    model,
    prices: { inputPerM, outputPerM },
    dailyCapUsd: Math.min(cap, MAX_DAILY_CAP_USD),
    ipHashSecret,
  };
}
