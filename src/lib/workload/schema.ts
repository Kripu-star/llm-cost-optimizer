import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type WorkloadLine } from "@/lib/engine/types";

/** Upper bounds: generous for real workloads, but they stop absurd input. */
export const LIMITS = {
  maxLines: 10,
  maxRequestsPerMonth: 1_000_000_000,
  maxTokensPerRequest: 2_000_000,
  maxLabelLength: 80,
} as const;

const share = z.number().min(0, "Must be at least 0%").max(1, "Must be at most 100%");

/**
 * One workload line, checked at runtime. Used for form input, for state
 * restored from localStorage, and (Day 3) for the LLM intake output.
 * `satisfies` makes the compiler check that it matches the engine's type.
 */
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(LIMITS.maxLabelLength),
  modelId: z.string().min(1, "Choose a model"),
  requestsPerMonth: z.number().int("Whole number").min(1, "At least 1").max(LIMITS.maxRequestsPerMonth),
  avgInputTokens: z.number().int("Whole number").min(1, "At least 1").max(LIMITS.maxTokensPerRequest),
  avgOutputTokens: z.number().int("Whole number").min(1, "At least 1").max(LIMITS.maxTokensPerRequest),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: share,
  batchableShare: share,
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
}) satisfies z.ZodType<WorkloadLine>;

export const workloadSchema = z.array(workloadLineSchema).min(1).max(LIMITS.maxLines);
