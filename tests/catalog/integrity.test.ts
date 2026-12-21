import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/catalog/models";
import { combineTiers, PROVIDER_TIERS, TIERS } from "@/lib/catalog/tiers";
import { LEADERBOARD, scoreTier } from "@/lib/catalog/leaderboard";
import { TASK_TYPES } from "@/lib/engine/types";

// These tests guard the data, not the math: they stop an unsourced price or a
// tier placement for a model we don't have prices for from ever shipping.
describe("catalog integrity", () => {
  it("every model has an https source URL and a YYYY-MM-DD checked date", () => {
    for (const m of MODELS) {
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\//);
      expect(m.checkedOn, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("model ids are unique", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("prices are positive finite numbers", () => {
    for (const m of MODELS) {
      const prices = [m.inputPerM, m.outputPerM, m.cacheWritePerM, m.cacheReadPerM, m.batchInputPerM, m.batchOutputPerM];
      for (const p of prices) {
        if (p === undefined) continue; // missing = lever not offered, which is allowed
        expect(Number.isFinite(p) && p > 0, m.id).toBe(true);
      }
    }
  });

  it("every source URL is listed in PRICING_SOURCES.md", () => {
    const doc = readFileSync(join(process.cwd(), "PRICING_SOURCES.md"), "utf8");
    for (const m of MODELS) {
      expect(doc.includes(m.sourceUrl.split("#")[0]), m.id).toBe(true);
    }
  });

  it("discounted prices are never above the normal price", () => {
    for (const m of MODELS) {
      if (m.cacheReadPerM !== undefined) expect(m.cacheReadPerM, m.id).toBeLessThan(m.inputPerM);
      if (m.batchInputPerM !== undefined) expect(m.batchInputPerM, m.id).toBeLessThan(m.inputPerM);
      if (m.batchOutputPerM !== undefined) expect(m.batchOutputPerM, m.id).toBeLessThan(m.outputPerM);
      // Batch is all-or-nothing: both prices or neither.
      expect(m.batchInputPerM === undefined, m.id).toBe(m.batchOutputPerM === undefined);
    }
  });

  it("every tiered model exists in the price catalog, for all six task types", () => {
    const known = new Set(MODELS.map((m) => m.id));
    expect(Object.keys(TIERS).sort()).toEqual([...TASK_TYPES].sort());
    for (const task of TASK_TYPES) {
      for (const modelId of Object.keys(TIERS[task])) {
        expect(known.has(modelId), `${task}: ${modelId}`).toBe(true);
      }
    }
  });

  it("follows the MODEL_TIERS.md rules: every model is placed somewhere, and only OpenAI, Anthropic and Google models are tier 1", () => {
    const topLabs = new Set(["openai", "anthropic", "google"]);
    for (const m of MODELS) {
      const placed = TASK_TYPES.filter((task) => PROVIDER_TIERS[task][m.id] !== undefined);
      expect(placed.length, `${m.id} has no tier anywhere`).toBeGreaterThan(0);
      for (const task of placed) {
        if (!topLabs.has(m.provider)) expect(TIERS[task][m.id], `${task}: ${m.id}`).not.toBe(1);
      }
    }
  });

  it("every catalog model has a leaderboard entry (a score or an explicit null), and the leaderboard is cited in MODEL_TIERS.md", () => {
    for (const m of MODELS) {
      expect(m.id in LEADERBOARD.scores, `${m.id} missing from LEADERBOARD`).toBe(true);
    }
    const doc = readFileSync(join(process.cwd(), "MODEL_TIERS.md"), "utf8");
    expect(doc).toContain(LEADERBOARD.url);
  });
});

describe("tiers: provider and leaderboard must agree", () => {
  it("scoreTier bands are measured from the best score, and no score means tier 3", () => {
    expect(scoreTier(60, 60)).toBe(1);
    expect(scoreTier(50, 60)).toBe(1); // exactly 10 below
    expect(scoreTier(49, 60)).toBe(2);
    expect(scoreTier(40, 60)).toBe(2); // exactly 20 below
    expect(scoreTier(39, 60)).toBe(3);
    expect(scoreTier(null, 60)).toBe(3);
  });

  it("takes the lower of the two tiers and never adds a model the provider didn't list", () => {
    const provider = { chat: { a: 1, b: 2, c: 1 }, classification_extraction: {}, summarisation: {}, code_generation: { a: 1 }, rag_qa: {}, agentic: {} } as const;
    const out = combineTiers(provider, { a: 60, b: 59, c: 30, d: 60 });
    expect(out.chat).toEqual({ a: 1, b: 2, c: 3 }); // b: leaderboard says 1, provider says 2 -> 2
    expect(out.code_generation).toEqual({ a: 1 });
    expect(out.rag_qa).toEqual({});
  });

  it("a model never ends up above its provider tier in the shipped table", () => {
    for (const task of TASK_TYPES) {
      expect(Object.keys(TIERS[task]).sort()).toEqual(Object.keys(PROVIDER_TIERS[task]).sort());
      for (const [id, tier] of Object.entries(TIERS[task])) {
        expect(tier, `${task}: ${id}`).toBeGreaterThanOrEqual(PROVIDER_TIERS[task][id]!);
      }
    }
  });
});
