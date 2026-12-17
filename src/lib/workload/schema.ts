import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type WorkloadLine } from "@/lib/engine/types";

/** Upper bounds: generous for real workloads, but they stop absurd input. */
export const LIMITS = {
  maxLines: 10,
  maxRequestsPerMonth: 1_000_000_000,
  maxTokensPerRequest: 2_000_000,
  maxLabelLength: 80,
} as const;

/**
 * DRAFT check: is this shaped like a workload line (right fields, right
 * types)? An unfinished line passes. Used to restore form state from
 * localStorage, so one incomplete line never wipes the user's other lines.
 * `satisfies` makes the compiler check that it matches the engine's type.
 */
export const draftLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(LIMITS.maxLabelLength),
  modelId: z.string().max(100),
  requestsPerMonth: z.number(),
  avgInputTokens: z.number(),
  avgOutputTokens: z.number(),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: z.number(),
  batchableShare: z.number(),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
}) satisfies z.ZodType<WorkloadLine>;

export const draftWorkloadSchema = z.array(draftLineSchema).min(1).max(LIMITS.maxLines);

const share = z.number().min(0, "Must be at least 0%").max(1, "Must be at most 100%");

/**
 * STRICT check: is this line complete and in range, ready for the engine?
 * Same shape as the draft, with tighter rules on the fields a user fills in.
 * Used for inline form errors, before calculating, and (Day 3) on LLM intake output.
 */
export const workloadLineSchema = draftLineSchema.extend({
  modelId: z.string().min(1, "Choose a model").max(100),
  requestsPerMonth: z.number().int("Whole number").min(1, "At least 1").max(LIMITS.maxRequestsPerMonth),
  avgInputTokens: z.number().int("Whole number").min(1, "At least 1").max(LIMITS.maxTokensPerRequest),
  avgOutputTokens: z.number().int("Whole number").min(1, "At least 1").max(LIMITS.maxTokensPerRequest),
  cachedPrefixShare: share,
  batchableShare: share,
}) satisfies z.ZodType<WorkloadLine>;

export const workloadSchema = z.array(workloadLineSchema).min(1).max(LIMITS.maxLines);
