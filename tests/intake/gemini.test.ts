import { afterEach, describe, expect, it, vi } from "vitest";
import { callGemini } from "@/lib/intake/gemini";

const req = {
  apiKey: "test-key", model: "test-model", systemInstruction: "sys", input: "in",
  jsonSchema: {}, maxOutputTokens: 100, timeoutMs: 1000,
};

/** Response shaped like the example in Google's Interactions API reference. */
function completed(text: string) {
  return {
    id: "v1_x", object: "interaction", status: "completed",
    steps: [{ type: "model_output", content: [{ type: "text", text }] }],
    usage: { total_input_tokens: 7, total_output_tokens: 23, total_thought_tokens: 49, total_tokens: 79 },
  };
}

function mockFetch(impl: () => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("Gemini client", () => {
  it("extracts the output text and token usage from a completed interaction", async () => {
    const fetchMock = mockFetch(async () => Response.json(completed('{"lines":[]}')));
    const r = await callGemini(req);
    expect(r).toEqual({ ok: true, text: '{"lines":[]}', usage: { inputTokens: 7, outputTokens: 23, thoughtTokens: 49 } });
    // The key goes in a header, never in the URL, and the request opts out of storage.
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("test-key");
    expect(JSON.parse(init.body as string).store).toBe(false);
  });

  it("reports rate limiting, HTTP errors and cut-off answers as failures, keeping usage when given", async () => {
    mockFetch(async () => new Response("{}", { status: 429 }));
    expect(await callGemini(req)).toMatchObject({ ok: false, kind: "rate_limited" });

    // The real error we got from Google when gemini-4-hydrogen was overloaded.
    mockFetch(async () => Response.json(
      { error: { code: "service_unavailable", message: "gemini-4-hydrogen is currently experiencing high demand" } },
      { status: 503 },
    ));
    expect(await callGemini(req)).toMatchObject({ ok: false, kind: "unavailable", status: 503 });

    mockFetch(async () => Response.json({ error: { code: "invalid_request", message: "bad field" } }, { status: 400 }));
    expect(await callGemini(req)).toMatchObject({ ok: false, kind: "http_error", status: 400, detail: "invalid_request: bad field" });

    mockFetch(async () => Response.json({ ...completed('{"lines":'), status: "incomplete" }));
    expect(await callGemini(req)).toMatchObject({ ok: false, kind: "incomplete", usage: { outputTokens: 23 } });
  });

  it("turns a timeout into a failure instead of hanging", async () => {
    mockFetch(async () => { throw new DOMException("timed out", "TimeoutError"); });
    expect(await callGemini(req)).toMatchObject({ ok: false, kind: "timeout" });
  });
});
