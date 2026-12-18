import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Reserve a worst-case estimate against today's cap (atomic, in Postgres).
 * Returns the UTC day charged, or null if the call would exceed the cap or
 * the database is unreachable (fail closed: no reservation, no LLM call).
 */
export async function reserveSpend(client: SupabaseClient, estimateUsd: number, capUsd: number): Promise<string | null> {
  const { data, error } = await client.rpc("reserve_llm_spend", { p_estimate: estimateUsd, p_cap: capUsd });
  if (error || typeof data !== "string") return null;
  return data;
}

/**
 * Replace the estimate with the real cost. If this fails we keep the
 * estimate, which over-counts: the safe direction for a spending cap.
 */
export async function settleSpend(client: SupabaseClient, day: string, estimateUsd: number, actualUsd: number): Promise<void> {
  await client.rpc("settle_llm_spend", { p_day: day, p_estimate: estimateUsd, p_actual: actualUsd });
}
