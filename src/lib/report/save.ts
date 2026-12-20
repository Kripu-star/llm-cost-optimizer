import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { newSlug, type ReportSnapshot } from "./build";

/** Postgres error code for a unique-constraint violation. */
const UNIQUE_VIOLATION = "23505";

/**
 * Insert a report snapshot under a fresh random slug. Returns its id and slug,
 * or null if the database refused. A slug clash is astronomically unlikely,
 * but we retry once anyway.
 */
export async function insertReport(
  client: SupabaseClient,
  snap: ReportSnapshot,
  source: "manual" | "intake",
): Promise<{ id: string; slug: string } | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const slug = newSlug();
    const { data, error } = await client
      .from("reports")
      .insert({
        slug,
        workload: snap.workload,
        assumptions: snap.assumptions,
        result: snap.result,
        model_names: snap.modelNames,
        current_monthly: round2(snap.result.currentMonthly),
        optimized_monthly: round2(snap.result.optimizedMonthly),
        annual_savings: round2(snap.result.annualSavings),
        engine_version: snap.engineVersion,
        catalog_checked_on: snap.catalogCheckedOn,
        source,
      })
      .select("id")
      .single();
    if (!error && data) return { id: data.id as string, slug };
    if (error?.code !== UNIQUE_VIOLATION) {
      console.error("report insert failed", { code: error?.code, message: error?.message });
      return null;
    }
  }
  return null;
}

/** Columns are numeric(14,2); round here so the stored value is what we mean, not Postgres's rounding. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
