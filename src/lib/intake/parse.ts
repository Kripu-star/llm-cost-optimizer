import type { WorkloadLine } from "@/lib/engine/types";
import { intakeResponseSchema, type InferableField } from "./schema";

/** Extra information about each extracted line, for the review screen. */
export interface IntakeLineMeta {
  inferred: InferableField[];
  /** The user's own words for their model, shown when we couldn't match it. */
  mentionedModel: string | null;
}

export type IntakeParseResult =
  | { ok: true; lines: WorkloadLine[]; meta: Record<string, IntakeLineMeta> }
  | { ok: false; reason: "invalid_json" | "schema" | "not_a_workload"; detail: string };

/**
 * Turn the LLM's raw text into workload lines, or say exactly why not.
 * Never throws: every failure becomes a result the route can turn into
 * "please use the manual form".
 *
 * @param knownModelIds ids in our price catalog; anything else is cleared so
 *   the user must pick, because a made-up id would break the engine.
 * @param makeId creates each line's id (injected so tests are deterministic).
 */
export function parseIntakeOutput(
  text: string,
  knownModelIds: ReadonlySet<string>,
  makeId: (index: number) => string,
): IntakeParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "invalid_json", detail: "Model output was not valid JSON." };
  }

  const parsed = intakeResponseSchema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, reason: "schema", detail: `${first.path.join(".")}: ${first.message}` };
  }

  if (!parsed.data.isWorkloadDescription) {
    return { ok: false, reason: "not_a_workload", detail: "Model judged the text not to describe an LLM workload." };
  }

  const lines: WorkloadLine[] = [];
  const meta: Record<string, IntakeLineMeta> = {};
  parsed.data.lines.forEach((l, index) => {
    const id = makeId(index);
    const modelKnown = l.modelId !== null && knownModelIds.has(l.modelId);
    lines.push({
      id,
      label: l.label,
      modelId: modelKnown ? l.modelId! : "",
      requestsPerMonth: l.requestsPerMonth,
      avgInputTokens: l.avgInputTokens,
      avgOutputTokens: l.avgOutputTokens,
      taskType: l.taskType,
      quality: l.quality,
      cachedPrefixShare: l.cachedPrefixShare,
      batchableShare: l.batchableShare,
      alreadyCaching: l.alreadyCaching,
      alreadyBatching: l.alreadyBatching,
    });
    meta[id] = { inferred: [...new Set(l.inferred)], mentionedModel: l.mentionedModel };
  });
  return { ok: true, lines, meta };
}
