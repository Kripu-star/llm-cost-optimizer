import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/catalog/models";
import { TIERS } from "@/lib/catalog/tiers";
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
});
