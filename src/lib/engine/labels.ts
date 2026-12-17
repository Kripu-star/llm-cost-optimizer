import type { QualityRequirement, TaskType } from "./types";

/** Human-readable names, shared by the engine's reason text and the UI. */
export const TASK_LABELS: Record<TaskType, string> = {
  chat: "chat",
  classification_extraction: "classification / extraction",
  summarisation: "summarisation",
  code_generation: "code generation",
  rag_qa: "RAG / Q&A",
  agentic: "agentic / multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "must stay frontier",
  good_enough: "good enough is fine",
  cheapest: "cheapest that works",
};
