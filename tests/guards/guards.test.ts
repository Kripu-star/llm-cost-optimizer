import { describe, expect, it } from "vitest";
import { clientIp, hashIp } from "@/lib/guards/clientIp";
import { actualCostUsd, maxInputTokens, worstCaseCostUsd } from "@/lib/guards/cost";
import { checkDescription } from "@/lib/guards/input";
import { INTAKE_LIMITS } from "@/lib/guards/limits";
import { readIntakeConfig } from "@/lib/intake/config";

// Made-up round prices for the arithmetic; not the real intake model's prices.
const prices = { inputPerM: 2, outputPerM: 10 };

describe("input length guard", () => {
  it("rejects text that is too short, too long, or not text, and trims what it accepts", () => {
    expect(checkDescription("hi").ok).toBe(false);
    expect(checkDescription("x".repeat(INTAKE_LIMITS.maxChars + 1)).ok).toBe(false);
    expect(checkDescription(42).ok).toBe(false);
    expect(checkDescription("  a support bot, 40k chats a month  ")).toEqual({
      ok: true,
      description: "a support bot, 40k chats a month",
    });
  });
});

describe("LLM cost bounds", () => {
  it("bounds input tokens by UTF-8 bytes, not characters", () => {
    expect(maxInputTokens("abc")).toBe(3);
    expect(maxInputTokens("💸")).toBe(4); // one character, four bytes
  });

  it("reserves a worst case that is never below the actual cost of a capped call", () => {
    const prompt = "x".repeat(1000);
    const worst = worstCaseCostUsd(prompt, 3000, prices);
    // (1000 × 2 + 2 × 3000 × 10) / 1M
    expect(worst).toBeCloseTo(0.062, 10);
    // A call that uses every allowed token, including the same again in thinking, fits inside it.
    const actual = actualCostUsd({ inputTokens: 1000, outputTokens: 3000, thoughtTokens: 3000 }, prices);
    expect(actual).toBeLessThanOrEqual(worst);
  });
});

describe("client IP", () => {
  it("takes the first x-forwarded-for entry and never exposes the raw IP in the hash", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(clientIp(headers)).toBe("203.0.113.7");
    const hashed = hashIp("203.0.113.7", "secret");
    expect(hashed).not.toContain("203");
    expect(hashed).toBe(hashIp("203.0.113.7", "secret")); // stable, so counting works
    expect(hashed).not.toBe(hashIp("203.0.113.7", "other-secret"));
  });
});

describe("intake config", () => {
  const full = {
    LLM_API_KEY: "k", LLM_MODEL: "m", LLM_INPUT_PRICE_PER_M: "1", LLM_OUTPUT_PRICE_PER_M: "2",
    LLM_DAILY_CAP_USD: "4", IP_HASH_SECRET: "s",
  };

  it("turns the AI intake off when a price or the cap is missing, instead of guessing", () => {
    expect(readIntakeConfig(full)).not.toBeNull();
    expect(readIntakeConfig({ ...full, LLM_INPUT_PRICE_PER_M: "" })).toBeNull();
    expect(readIntakeConfig({ ...full, LLM_DAILY_CAP_USD: undefined })).toBeNull();
    expect(readIntakeConfig({ ...full, LLM_OUTPUT_PRICE_PER_M: "abc" })).toBeNull();
  });

  it("never allows a daily cap above the brief's $5", () => {
    expect(readIntakeConfig({ ...full, LLM_DAILY_CAP_USD: "50" })?.dailyCapUsd).toBe(5);
  });
});
