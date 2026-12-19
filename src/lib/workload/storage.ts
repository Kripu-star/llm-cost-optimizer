import { z } from "zod";
import { DEFAULT_ASSUMPTIONS, assumptionsSchema } from "@/lib/engine/assumptions";
import type { Assumptions, WorkloadLine } from "@/lib/engine/types";
import type { IntakeLineMeta } from "@/lib/intake/parse";
import { INFERABLE_FIELDS } from "@/lib/intake/schema";
import { draftWorkloadSchema } from "./schema";

/** Bump the version if the line shape changes, so old saved data is ignored, not misread. */
export const STORAGE_KEY = "workload:v1";

/**
 * Read saved lines, including unfinished ones. Returns null if nothing is saved
 * or the data isn't shaped like a workload
 * (corrupt, edited by hand, or saved by an older version of the form).
 */
export function loadWorkload(storage: Pick<Storage, "getItem">): WorkloadLine[] | null {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return null;
  try {
    const parsed = draftWorkloadSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null; // not valid JSON
  }
}

export function saveWorkload(storage: Pick<Storage, "setItem">, lines: readonly WorkloadLine[]): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(lines));
}

// ---------- "AI guess" labels ----------

/** Which fields the AI estimated, per line id. Saved separately so the workload format stays unchanged. */
export const META_STORAGE_KEY = "intakeMeta:v1";

const metaSchema = z.record(
  z.string(),
  z.object({ inferred: z.array(z.enum(INFERABLE_FIELDS)), mentionedModel: z.string().nullable() }),
);

/**
 * Read saved labels, keeping only lines that still exist. Labels must survive
 * a reload: until the user edits a field, an estimated value must stay marked.
 */
export function loadIntakeMeta(
  storage: Pick<Storage, "getItem">,
  lineIds: ReadonlySet<string>,
): Record<string, IntakeLineMeta> {
  const raw = storage.getItem(META_STORAGE_KEY);
  if (raw === null) return {};
  try {
    const parsed = metaSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return {};
    return Object.fromEntries(Object.entries(parsed.data).filter(([id]) => lineIds.has(id)));
  } catch {
    return {};
  }
}

export function saveIntakeMeta(storage: Pick<Storage, "setItem">, meta: Record<string, IntakeLineMeta>): void {
  storage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
}

// ---------- Results-page assumptions (routing share, cache hit rate) ----------

export const ASSUMPTIONS_STORAGE_KEY = "assumptions:v1";

/** Saved assumptions, or the defaults if nothing valid is saved. */
export function loadAssumptions(storage: Pick<Storage, "getItem">): Assumptions {
  const raw = storage.getItem(ASSUMPTIONS_STORAGE_KEY);
  if (raw === null) return DEFAULT_ASSUMPTIONS;
  try {
    const parsed = assumptionsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_ASSUMPTIONS;
  } catch {
    return DEFAULT_ASSUMPTIONS;
  }
}

export function saveAssumptions(storage: Pick<Storage, "setItem">, assumptions: Assumptions): void {
  storage.setItem(ASSUMPTIONS_STORAGE_KEY, JSON.stringify(assumptions));
}
