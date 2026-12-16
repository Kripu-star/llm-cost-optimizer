import type { TierTable } from "@/lib/engine/types";

/**
 * Quality tier of each model per task type (1 = frontier, 2 = good enough,
 * 3 = cheapest that works). Each placement must be backed by a source in
 * MODEL_TIERS.md. A model missing from a task type is never recommended for it.
 *
 * Intentionally empty until the placements are researched by hand.
 */
export const TIERS: TierTable = {
  chat: {},
  classification_extraction: {},
  summarisation: {},
  code_generation: {},
  rag_qa: {},
  agentic: {},
};
