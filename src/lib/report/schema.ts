import { z } from "zod";
import { assumptionsSchema } from "@/lib/engine/assumptions";
import type { LineResult, ReportResult } from "@/lib/engine/types";
import { workloadSchema } from "@/lib/workload/schema";

/** Body of POST /api/reports. Only inputs: the server computes the result itself. */
export const saveReportRequestSchema = z.object({
  workload: workloadSchema.refine(
    (lines) => new Set(lines.map((l) => l.id)).size === lines.length,
    "Line ids must be unique",
  ),
  assumptions: assumptionsSchema,
  source: z.enum(["manual", "intake"]),
});

const money = z.number().finite();

const lineResultSchema = z.object({
  lineId: z.string(),
  currentModelId: z.string(),
  recommendedModelId: z.string(),
  currentMonthly: money,
  optimizedMonthly: money,
  savings: z.object({
    modelChange: money,
    modelChangeKind: z.enum(["downgrade", "routing", "none"]),
    caching: money,
    batch: money,
  }),
  reason: z.string(),
  alternatives: z.array(z.object({ modelId: z.string(), tier: z.union([z.literal(1), z.literal(2), z.literal(3)]), monthly: money })),
}) satisfies z.ZodType<LineResult>;

/**
 * Shape check for a report read back from the database. We wrote it, but the
 * public page shouldn't crash on a row edited by hand or saved by an older
 * engine version: it shows "not found" instead.
 */
export const reportResultSchema = z.object({
  lines: z.array(lineResultSchema),
  currentMonthly: money,
  optimizedMonthly: money,
  annualSavings: money,
  meterlineExtraMonthly: money,
}) satisfies z.ZodType<ReportResult>;
