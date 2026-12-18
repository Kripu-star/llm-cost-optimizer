import { MODELS } from "@/lib/catalog/models";
import type { WorkloadLine } from "@/lib/engine/types";
import { LIMITS } from "./schema";

/** A fresh starter line. The id is passed in: random ids may only be made in event handlers, never during render. */
export function newLine(id: string): WorkloadLine {
  return {
    id,
    label: "",
    modelId: MODELS[0]?.id ?? "",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    batchableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
  };
}

/** True if the user hasn't changed anything in this line since it was created. */
export function isUntouched(line: WorkloadLine): boolean {
  const fresh = newLine(line.id);
  return (Object.keys(fresh) as Array<keyof WorkloadLine>).every((k) => fresh[k] === line[k]);
}

/**
 * Add lines from the AI intake to what the user already has. Untouched
 * starter lines are replaced rather than kept as empty extras; anything the
 * user typed is kept. Stops at the line limit and reports what didn't fit.
 */
export function mergeExtracted(
  existing: readonly WorkloadLine[],
  extracted: readonly WorkloadLine[],
): { lines: WorkloadLine[]; added: number; dropped: number } {
  const kept = existing.filter((l) => !isUntouched(l));
  const room = Math.max(0, LIMITS.maxLines - kept.length);
  const toAdd = extracted.slice(0, room);
  return { lines: [...kept, ...toAdd], added: toAdd.length, dropped: extracted.length - toAdd.length };
}
