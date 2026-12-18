import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/engine/types";
import { LIMITS } from "@/lib/workload/schema";

/** Fields the model may have estimated rather than read from the description. */
export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
  "alreadyCaching",
  "alreadyBatching",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

const int = (max: number) => z.number().int().min(1).max(max);
const share = z.number().min(0).max(1);

/**
 * What the LLM must return for one workload line. The SAME schema is
 * (1) sent to Gemini as a JSON Schema to constrain its output and
 * (2) used to validate the output in code, because providers silently drop
 * schema rules they don't support. The `describe` texts become JSON Schema
 * "description" fields, which the model reads as per-field instructions.
 */
export const intakeLineSchema = z.object({
  label: z.string().max(LIMITS.maxLabelLength).describe("Short name for this workload, e.g. 'support bot'."),
  mentionedModel: z
    .string()
    .max(100)
    .nullable()
    .describe("The model the user mentioned, in their own words, e.g. 'GPT-4-class'. null if none."),
  modelId: z
    .string()
    .max(100)
    .nullable()
    .describe("Exactly one id from the allowed model list that matches the mentioned model. null if none clearly matches."),
  requestsPerMonth: int(LIMITS.maxRequestsPerMonth).describe("Requests (API calls) per month."),
  avgInputTokens: int(LIMITS.maxTokensPerRequest).describe("Average input tokens per request, including system prompt and context."),
  avgOutputTokens: int(LIMITS.maxTokensPerRequest).describe("Average output tokens per request."),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: share.describe("Share of input tokens (0 to 1) that is identical on every request, such as a system prompt."),
  batchableShare: share.describe("Share of requests (0 to 1) that can wait up to 24 hours, such as nightly jobs."),
  alreadyCaching: z.boolean().describe("true only if the user says they already use prompt caching."),
  alreadyBatching: z.boolean().describe("true only if the user says they already use a batch API."),
  inferred: z
    .array(z.enum(INFERABLE_FIELDS))
    .describe("Every field you estimated because the description did not state it."),
});

/**
 * isWorkloadDescription comes FIRST so the model decides it before writing
 * any lines. Without it the model had no valid way to say "this is not a
 * workload": with at least one line required, a song still produced a made-up
 * "general task" line. Lines may now be empty, but only when it says false.
 */
export const intakeResponseSchema = z
  .object({
    isWorkloadDescription: z
      .boolean()
      .describe("false if the text is not about using LLM APIs (a song, a story, gibberish, an unrelated question)."),
    lines: z.array(intakeLineSchema).max(LIMITS.maxLines).describe("Empty when isWorkloadDescription is false."),
  })
  .refine((r) => !r.isWorkloadDescription || r.lines.length > 0, {
    message: "A workload description must produce at least one line",
    path: ["lines"],
  });
export type IntakeResponse = z.infer<typeof intakeResponseSchema>;

/**
 * JSON Schema version of the response schema, sent to the provider.
 * The "$schema" dialect line is dropped: the provider's examples don't use it.
 */
const generated = z.toJSONSchema(intakeResponseSchema);
delete generated.$schema;
export const intakeJsonSchema = generated;
