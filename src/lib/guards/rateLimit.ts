import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface RateRule {
  name: string;
  limit: number;
  windowSeconds: number;
}

/**
 * Count this request against every rule; allowed only if all pass.
 * Fails CLOSED: if the database can't be reached, the request is refused,
 * because an LLM endpoint without a working limiter is an open wallet.
 */
export async function checkRateLimit(
  client: SupabaseClient,
  route: string,
  ipHash: string,
  rules: readonly RateRule[],
): Promise<boolean> {
  for (const rule of rules) {
    const { data, error } = await client.rpc("hit_rate_limit", {
      p_bucket: `${route}:${rule.name}:${ipHash}`,
      p_limit: rule.limit,
      p_window_seconds: rule.windowSeconds,
    });
    if (error || data !== true) return false;
  }
  return true;
}
