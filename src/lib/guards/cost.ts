/**
 * Cost bounds for one intake call. Pure functions, no network.
 */

/** Paid-tier prices of the intake model, USD per 1M tokens (from env, see intake/config.ts). */
export interface LlmPrices {
  inputPerM: number;
  outputPerM: number;
}

/** Token counts reported by the provider after a call. */
export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  /** "Thinking" tokens. Assumed billed at the output price (the conservative choice). */
  thoughtTokens: number;
}

const PER_M = 1_000_000;

/**
 * Upper bound on input tokens without calling a tokenizer.
 * Byte-level tokenizers never produce more tokens than there are UTF-8 bytes,
 * because every token covers at least one byte. Characters would be wrong:
 * an emoji is one character but four bytes and can be several tokens.
 */
export function maxInputTokens(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Worst-case cost of one call, reserved against the daily cap BEFORE calling.
 * Output is capped by maxOutputTokens; thinking tokens are assumed to be at
 * most the same amount again (we ask for minimal thinking). The real cost
 * from the provider's usage report replaces this estimate after the call.
 */
export function worstCaseCostUsd(promptText: string, maxOutputTokens: number, prices: LlmPrices): number {
  const input = maxInputTokens(promptText) * prices.inputPerM;
  const outputAndThinking = 2 * maxOutputTokens * prices.outputPerM;
  return (input + outputAndThinking) / PER_M;
}

/** Actual cost of a finished call, from the provider's usage report. */
export function actualCostUsd(usage: LlmUsage, prices: LlmPrices): number {
  return (
    (usage.inputTokens * prices.inputPerM + (usage.outputTokens + usage.thoughtTokens) * prices.outputPerM) / PER_M
  );
}
