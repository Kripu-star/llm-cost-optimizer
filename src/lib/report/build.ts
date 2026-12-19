import { ENGINE_VERSION, analyzeWorkload } from "@/lib/engine/analyze";
import type { Assumptions, ModelPrice, ReportResult, TierTable, WorkloadLine } from "@/lib/engine/types";

/**
 * Everything a public report page needs, frozen at save time. Prices change,
 * so a shared report shows the numbers as they were, with the price date.
 */
export interface ReportSnapshot {
  workload: WorkloadLine[];
  assumptions: Assumptions;
  result: ReportResult;
  /** Display name of every model the report mentions, so old reports still read well if the catalog changes. */
  modelNames: Record<string, string>;
  engineVersion: string;
  /** Oldest "checked on" date among the prices this report used (YYYY-MM-DD). */
  catalogCheckedOn: string;
}

/**
 * Re-run the engine on the SERVER for a report being saved. The browser's
 * numbers are never trusted: only the inputs are stored, plus our own result.
 * Returns null if a line names a model that isn't in the catalog.
 */
export function buildSnapshot(
  workload: WorkloadLine[],
  assumptions: Assumptions,
  catalog: readonly ModelPrice[],
  tiers: TierTable,
): ReportSnapshot | null {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  if (workload.some((l) => !byId.has(l.modelId))) return null;

  const result = analyzeWorkload(workload, catalog, tiers, assumptions);

  const usedIds = new Set<string>();
  for (const l of result.lines) {
    usedIds.add(l.currentModelId);
    usedIds.add(l.recommendedModelId);
    for (const a of l.alternatives) usedIds.add(a.modelId);
  }
  const used = [...usedIds].map((id) => byId.get(id)!);

  return {
    workload,
    assumptions,
    result,
    modelNames: Object.fromEntries(used.map((m) => [m.id, m.displayName])),
    engineVersion: ENGINE_VERSION,
    // ISO dates sort correctly as strings.
    catalogCheckedOn: used.map((m) => m.checkedOn).sort()[0]!,
  };
}

const SLUG_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const SLUG_LENGTH = 10;
export const SLUG_PATTERN = /^[0-9a-zA-Z]{10}$/;

/**
 * Random, unguessable report id: 62^10 ≈ 8×10^17 possibilities, so nobody can
 * walk through other people's reports by trying URLs.
 * Uses rejection sampling so every character is equally likely
 * (256 isn't a multiple of 62, so a plain `byte % 62` would favour some).
 */
export function newSlug(random: (bytes: Uint8Array) => void = (b) => crypto.getRandomValues(b)): string {
  const limit = 256 - (256 % SLUG_ALPHABET.length); // 248: bytes >= this are thrown away
  let slug = "";
  const buf = new Uint8Array(16);
  while (slug.length < SLUG_LENGTH) {
    random(buf);
    for (const byte of buf) {
      if (byte < limit && slug.length < SLUG_LENGTH) slug += SLUG_ALPHABET[byte % SLUG_ALPHABET.length];
    }
  }
  return slug;
}
