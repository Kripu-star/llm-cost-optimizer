/**
 * Abuse-protection settings in one place, so README/ARCHITECTURE can point here.
 * These are product choices, not facts: change them here, and update the docs.
 */
export const INTAKE_LIMITS = {
  /** Shortest description worth sending to the LLM. */
  minChars: 10,
  /** Longest description accepted. Bounds the input cost of every call. */
  maxChars: 2000,
  /** Output cap sent to the model. 10 lines of JSON fit comfortably. */
  maxOutputTokens: 3000,
  /**
   * Give up on the LLM after this long and fall back to the manual form.
   * 15 s was too short: with thinking on, gemini-4-hydrogen timed out on the
   * brief's two-workload example. Must stay below the route's maxDuration.
   */
  timeoutMs: 45_000,
} as const;

/** Per-IP fixed windows. Every rule must pass. */
export const RATE_LIMITS = {
  intake: [
    { name: "minute", limit: 5, windowSeconds: 60 },
    { name: "day", limit: 20, windowSeconds: 86_400 },
  ],
} as const;

/** The brief's hard limit. The configured cap may be lower, never higher. */
export const MAX_DAILY_CAP_USD = 5;
