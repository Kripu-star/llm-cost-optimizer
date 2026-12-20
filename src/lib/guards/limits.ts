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
   * gemini-3.5-flash-lite answered the brief's example in ~2.4 s, so 20 s is
   * a wide margin. Must stay below the route's maxDuration.
   */
  timeoutMs: 20_000,
} as const;

/** Per-IP fixed windows. Every rule must pass. */
export const RATE_LIMITS = {
  intake: [
    { name: "minute", limit: 5, windowSeconds: 60 },
    { name: "day", limit: 20, windowSeconds: 86_400 },
  ],
  /** Saving a report writes one database row; no LLM cost, but stops table-filling. */
  reports: [
    { name: "minute", limit: 5, windowSeconds: 60 },
    { name: "day", limit: 50, windowSeconds: 86_400 },
  ],
} as const;

/** Per-IP limits for the email form: stricter, because each lead can send an email. */
export const LEAD_RATE_LIMITS = [
  { name: "minute", limit: 3, windowSeconds: 60 },
  { name: "day", limit: 10, windowSeconds: 86_400 },
] as const;

/** Largest accepted body for POST /api/reports and /api/leads. 10 full lines of JSON are ~4 KB. */
export const MAX_REPORT_BODY_BYTES = 20_000;

/** The brief's hard limit. The configured cap may be lower, never higher. */
export const MAX_DAILY_CAP_USD = 5;
