import { describe, expect, it } from "vitest";
import {
  META_STORAGE_KEY,
  STORAGE_KEY,
  loadIntakeMeta,
  loadWorkload,
  saveIntakeMeta,
  saveWorkload,
} from "@/lib/workload/storage";
import { line } from "../engine/fixtures";

/** Minimal in-memory stand-in for window.localStorage. */
function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("workload persistence", () => {
  it("restores exactly what was saved", () => {
    const storage = memoryStorage();
    const lines = [line({ id: "a" }), line({ id: "b", quality: "cheapest" })];
    saveWorkload(storage, lines);
    expect(loadWorkload(storage)).toEqual(lines);
  });

  it("restores unfinished lines too, so one incomplete line doesn't wipe the others", () => {
    const storage = memoryStorage();
    // No model chosen yet and an empty requests box (stored as 0): not ready to calculate, but must survive a reload.
    const lines = [line({ id: "a" }), line({ id: "b", modelId: "", requestsPerMonth: 0, cachedPrefixShare: 1.5 })];
    saveWorkload(storage, lines);
    expect(loadWorkload(storage)).toEqual(lines);
  });

  it("returns null for corrupt JSON or data that isn't shaped like a workload", () => {
    expect(loadWorkload(memoryStorage({ [STORAGE_KEY]: "{not json" }))).toBeNull();
    const wrongType = JSON.stringify([{ ...line(), requestsPerMonth: "lots" }]);
    expect(loadWorkload(memoryStorage({ [STORAGE_KEY]: wrongType }))).toBeNull();
    const unknownTask = JSON.stringify([{ ...line(), taskType: "poetry" }]);
    expect(loadWorkload(memoryStorage({ [STORAGE_KEY]: unknownTask }))).toBeNull();
    expect(loadWorkload(memoryStorage())).toBeNull();
  });
});

describe("AI-guess label persistence", () => {
  it("restores labels for lines that still exist and drops labels of deleted lines", () => {
    const storage = memoryStorage();
    saveIntakeMeta(storage, {
      a: { inferred: ["avgInputTokens", "quality"], mentionedModel: "GPT-4-class" },
      gone: { inferred: ["requestsPerMonth"], mentionedModel: null },
    });
    expect(loadIntakeMeta(storage, new Set(["a", "b"]))).toEqual({
      a: { inferred: ["avgInputTokens", "quality"], mentionedModel: "GPT-4-class" },
    });
  });

  it("ignores corrupt or wrongly shaped saved labels", () => {
    expect(loadIntakeMeta(memoryStorage({ [META_STORAGE_KEY]: "{oops" }), new Set(["a"]))).toEqual({});
    const badField = JSON.stringify({ a: { inferred: ["notAField"], mentionedModel: null } });
    expect(loadIntakeMeta(memoryStorage({ [META_STORAGE_KEY]: badField }), new Set(["a"]))).toEqual({});
  });
});
