import type { WorkloadLine } from "@/lib/engine/types";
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
