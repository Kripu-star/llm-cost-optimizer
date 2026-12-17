import { describe, expect, it } from "vitest";
import { STORAGE_KEY, loadWorkload, saveWorkload } from "@/lib/workload/storage";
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

  it("returns null for corrupt JSON or data that fails the schema", () => {
    expect(loadWorkload(memoryStorage({ [STORAGE_KEY]: "{not json" }))).toBeNull();
    const badShare = JSON.stringify([line({ cachedPrefixShare: 5 })]);
    expect(loadWorkload(memoryStorage({ [STORAGE_KEY]: badShare }))).toBeNull();
    expect(loadWorkload(memoryStorage())).toBeNull();
  });
});
