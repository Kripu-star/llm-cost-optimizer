import { describe, expect, it } from "vitest";
import { isUntouched, mergeExtracted, newLine } from "@/lib/workload/merge";
import { LIMITS } from "@/lib/workload/schema";
import { line } from "../engine/fixtures";

describe("adding AI-extracted workloads to the form", () => {
  it("keeps lines the user filled in and adds the extracted ones after them", () => {
    const mine = line({ id: "mine", label: "my bot" });
    const r = mergeExtracted([mine], [line({ id: "x1" }), line({ id: "x2" })]);
    expect(r.lines.map((l) => l.id)).toEqual(["mine", "x1", "x2"]);
    expect(r).toMatchObject({ added: 2, dropped: 0 });
  });

  it("replaces an untouched starter line instead of keeping it as an empty extra", () => {
    const starter = newLine("line-1");
    expect(isUntouched(starter)).toBe(true);
    expect(isUntouched({ ...starter, requestsPerMonth: 5 })).toBe(false);
    const r = mergeExtracted([starter], [line({ id: "x1" })]);
    expect(r.lines.map((l) => l.id)).toEqual(["x1"]);
  });

  it("stops at the line limit and reports how many didn't fit", () => {
    const full = Array.from({ length: LIMITS.maxLines - 1 }, (_, i) => line({ id: `m${i}` }));
    const r = mergeExtracted(full, [line({ id: "x1" }), line({ id: "x2" }), line({ id: "x3" })]);
    expect(r.lines).toHaveLength(LIMITS.maxLines);
    expect(r).toMatchObject({ added: 1, dropped: 2 });
  });
});
