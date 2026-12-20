import { z } from "zod";
import { saveReportRequestSchema } from "@/lib/report/schema";

/** Monthly LLM spend bands offered in the form (optional field). */
export const SPEND_BANDS = ["under_100", "100_1k", "1k_10k", "10k_plus", "not_sure"] as const;
export type SpendBand = (typeof SPEND_BANDS)[number];

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_100: "Under $100 / month",
  "100_1k": "$100 – $1,000 / month",
  "1k_10k": "$1,000 – $10,000 / month",
  "10k_plus": "Over $10,000 / month",
  not_sure: "Not sure",
};

export const LEAD_FIELD_LIMITS = { email: 254, company: 100, role: 100 } as const;

/** Optional text: trimmed, and an empty box becomes null so the database stores "not given". */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .default(null);

/**
 * Body of POST /api/leads: the report inputs (same as a share) plus contact details.
 * `website` is a honeypot: hidden from people, but bots that fill every field fill it.
 */
export const leadRequestSchema = saveReportRequestSchema.extend({
  email: z.string().trim().max(LEAD_FIELD_LIMITS.email).pipe(z.email("Enter a valid email address")),
  company: optionalText(LEAD_FIELD_LIMITS.company),
  role: optionalText(LEAD_FIELD_LIMITS.role),
  spendBand: z.enum(SPEND_BANDS).nullable().default(null),
  wantsCall: z.boolean().default(false),
  priceAlerts: z.boolean().default(false),
  website: z.string().max(200).default(""),
});

export type LeadRequest = z.infer<typeof leadRequestSchema>;
