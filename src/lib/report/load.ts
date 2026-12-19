import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db/supabase";
import { assumptionsSchema } from "@/lib/engine/assumptions";
import { workloadSchema } from "@/lib/workload/schema";
import { SLUG_PATTERN, type ReportSnapshot } from "./build";
import { reportResultSchema } from "./schema";

export interface SavedReport extends ReportSnapshot {
  createdAt: string;
}

const rowSchema = z.object({
  workload: workloadSchema,
  assumptions: assumptionsSchema,
  result: reportResultSchema,
  model_names: z.record(z.string(), z.string()),
  engine_version: z.string(),
  catalog_checked_on: z.string(),
  created_at: z.string(),
});

/**
 * A saved report for the public page, or null if there is none.
 *
 * Reports never change after saving, so the result is cached ("use cache")
 * and most visits never reach the database. "days", not "max", so a report
 * deleted by hand (e.g. after an abuse report) disappears within a day.
 *
 * Only report columns are selected. Email and company live in `leads`,
 * which this function never reads, so they can't leak onto a public page.
 */
export async function getSavedReport(slug: string): Promise<SavedReport | null> {
  "use cache";
  cacheLife("days");

  if (!SLUG_PATTERN.test(slug)) return null; // don't query for junk URLs

  const { data, error } = await db()
    .from("reports")
    .select("workload, assumptions, result, model_names, engine_version, catalog_checked_on, created_at")
    .eq("slug", slug)
    .maybeSingle();
  // Throw rather than return null: a database hiccup must not be cached as "not found".
  if (error) throw new Error(`Couldn't load report: ${error.message}`);
  if (!data) return null;

  const row = rowSchema.safeParse(data);
  if (!row.success) {
    console.error("saved report has an unexpected shape", { slug, issues: row.error.issues.slice(0, 3) });
    return null;
  }
  const r = row.data;
  return {
    workload: r.workload,
    assumptions: r.assumptions,
    result: r.result,
    modelNames: r.model_names,
    engineVersion: r.engine_version,
    catalogCheckedOn: r.catalog_checked_on,
    createdAt: r.created_at,
  };
}
