import { INTAKE_LIMITS } from "./limits";

export type DescriptionCheck =
  | { ok: true; description: string }
  | { ok: false; message: string };

/** Validate the plain-English description before anything else happens. */
export function checkDescription(value: unknown): DescriptionCheck {
  if (typeof value !== "string") return { ok: false, message: "Description must be text." };
  const description = value.trim();
  if (description.length < INTAKE_LIMITS.minChars) {
    return { ok: false, message: `Please describe your workload in at least ${INTAKE_LIMITS.minChars} characters.` };
  }
  if (description.length > INTAKE_LIMITS.maxChars) {
    return { ok: false, message: `Please keep the description under ${INTAKE_LIMITS.maxChars} characters.` };
  }
  return { ok: true, description };
}
