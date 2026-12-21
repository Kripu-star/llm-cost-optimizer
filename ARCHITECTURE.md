# Architecture

One Next.js app on Vercel, one Supabase Postgres database, two outside APIs (Gemini for intake, Resend for email). The cost engine is a pure TypeScript module that runs in the browser and on the server, with no network calls.

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    UI["Workload form + results<br/>(React, client component)"]
    LS[("localStorage<br/>workload, AI-guess marks,<br/>assumptions")]
    ENG1["Cost engine<br/>src/lib/engine (pure TS)"]
  end

  subgraph Vercel["Vercel (Next.js 16, App Router)"]
    INTAKE["POST /api/intake"]
    REPORTS["POST /api/reports"]
    LEADS["POST /api/leads"]
    PAGE["/r/[slug] page<br/>cached for a day"]
    OG["/r/[slug]/opengraph-image<br/>+ twitter-image"]
    ENG2["Cost engine<br/>(same module, re-run on save)"]
  end

  subgraph Supabase["Supabase Postgres (RLS on, no policies)"]
    RT[("reports")]
    LT[("leads")]
    SP[("llm_spend_daily")]
    RL[("rate_limits")]
  end

  GEM["Google Gemini<br/>gemini-3.5-flash-lite"]
  RES["Resend"]

  UI <--> LS
  UI --> ENG1
  UI -- "plain-English text" --> INTAKE
  INTAKE -- "hit_rate_limit()" --> RL
  INTAKE -- "reserve / settle_llm_spend()" --> SP
  INTAKE -- "one call, JSON schema" --> GEM
  UI -- "Share click" --> REPORTS
  UI -- "email form" --> LEADS
  REPORTS --> ENG2
  LEADS --> ENG2
  REPORTS --> RT
  LEADS --> RT
  LEADS --> LT
  LEADS --> RES
  REPORTS -- "hit_rate_limit()" --> RL
  LEADS -- "hit_rate_limit()" --> RL
  PAGE --> RT
  OG --> RT
```

The server holds the only database key (service role). The browser never talks to Supabase directly, and the public page reads only the `reports` table, never `leads`.

## Data flow: plain-English input to final report

1. **Describe.** The user types a description (10–2,000 characters) and clicks "Fill the form for me". The browser POSTs it to `/api/intake`.
2. **Guard, cheapest check first** (`src/app/api/intake/route.ts`):
   1. Is the AI configured (key, prices, cap)? If not, fall back.
   2. Length check.
   3. Per-IP rate limit (5/min, 20/day), keyed by an HMAC of the IP.
   4. Reserve the worst-case cost of this call against today's cap, in one atomic SQL statement.
3. **One LLM call.** Gemini gets a system prompt (rules + the allowed model ids from the price catalog), the description wrapped in `<workload_description>` tags, and a JSON Schema generated from the same Zod schema the server validates with. Settings: minimal thinking, 3,000 output tokens max, 20 s timeout, no retries, `store: false`.
4. **Settle and validate.** The reservation is replaced by the real cost from the provider's usage report. The output is parsed and checked again in code with Zod: unknown model ids and out-of-range numbers are rejected. If the model decides the text isn't a workload (a song, a question), the form is left untouched.
5. **Review.** The new lines are *added* to the form (with Undo), and guessed fields show an "AI guess" badge until edited. Nothing is calculated yet. Every failure path returns `{ fallback: true, message }`, so the form always keeps working.
6. **Calculate.** "Calculate my savings" runs the engine in the browser (`analyzeWorkload`, in `src/lib/engine/analyze.ts`). For each line:
   - **Baseline:** today's cost, using the caching and batch the user says they already use.
   - **Model change:** either the cheapest model whose tier (`src/lib/catalog/tiers.ts`) meets the line's quality bar for its task type, or routing the easy share of requests to the cheapest model rated for that task. It picks whichever has the lowest cost after caching and batch, and never a model with a higher list cost.
   - **Caching, then batch:** applied to the chosen model, each measured from the step before.
   - Meterline's 20% committed-capacity discount is computed separately on the optimised cost.
7. **Results.** Headline numbers, a lever chart, per-line cards with the top three alternatives, and the method with editable assumptions. A savings band (over $1,000/month or under $50/month) changes the message and the email form.
8. **Save (only when asked).** Share POSTs the workload and assumptions (not the results) to `/api/reports`. The server:
   - checks the body size (20 KB max), the Zod schema and the rate limit;
   - **re-runs the engine itself**, so a client can't save made-up numbers;
   - stores a snapshot with the workload, assumptions, results, model names, engine version and price date, under a random 10-character slug.

   The email form does the same through `/api/leads`, stores the lead in a separate table, and sends the report link through Resend (best effort).
9. **Share.** `/r/<slug>` renders the snapshot, which is cached for a day because snapshots never change. Its Open Graph and X images are drawn on the server with the yearly savings figure. The page is `noindex` and contains no email or company.

## Why this stack

- **Next.js (App Router) + TypeScript.**
  - One codebase gives me the React UI, the API routes, server-rendered share pages and Open Graph images (`next/og`), with no separate backend.
  - TypeScript's strict types plus Zod schemas give one definition of a workload line, shared by the form, the intake validator, the API and the engine.
  - React fits a form-heavy, stateful UI. Next.js renders `/r/[slug]` on the server, which link-preview bots need.
- **Engine as a pure module.** `src/lib/engine` imports nothing from React or Next.js. It runs instantly in the browser, the server reuses it to verify saves, and Vitest tests it without mocks.
- **Supabase Postgres.**
  - It's real Postgres, so the spend cap and rate limits are single atomic SQL functions, not read-then-write code that can race.
  - I call it over its HTTP Data API, which avoids running out of Postgres connections from serverless functions.
  - RLS is on with no policies, so even a leaked public key reads nothing.
- **Gemini 3.5 Flash-Lite for intake.** It's the fastest of the models I tried (about 2.4 s on the brief's example). It supports JSON-schema output, which we still re-validate. The free tier keeps the running cost at zero, and the UI tells users free-tier inputs may be used by Google.
- **Resend** has a simple REST API, so I don't need an SDK: one `fetch` with an idempotency key.
- **Vercel** gives zero-config Next.js hosting, a preview deploy for every push, and serverless functions sized to this traffic.
- **Tailwind** keeps the styles next to the markup. No component library or template: the brief asks for none, and the page is small.

## Keeping LLM cost and latency bounded

**Cost.** A visitor cannot make the LLM spend more than $5 a day:

| Bound | Where | Value |
|---|---|---|
| Input size | `INTAKE_LIMITS.maxChars` | 2,000 characters |
| Output size | `maxOutputTokens` | 3,000 tokens |
| Calls per visitor | `RATE_LIMITS.intake` | 5 per minute, 20 per day per IP |
| Spend per day | `reserve_llm_spend()` + `MAX_DAILY_CAP_USD` | $5, clamped in code even if the env var says more |
| Retries | none | a failed call is never repeated automatically |

- **Reservation.** Before each call, the route reserves a worst-case cost:
  - input tokens are bounded by the UTF-8 byte count, because a token is never smaller than a byte;
  - thinking is assumed to be at most as large as the output cap.

  With the full prompt and a 2,000-character description that is about $0.017 at the paid-tier prices. The reservation only succeeds if today's total stays under the cap. After the call, it's settled to the real cost from the provider's usage report.
- **Timeouts.** If a call times out, we can't know whether it was billed, so the estimate stays.
- **Cap reached.** When the cap is reached, the box says the assistant has hit its daily budget and resets at 00:00 UTC, and the manual form keeps working.
- **Failing closed.** If the database is unreachable, the rate limit and the reservation both fail closed, so the AI turns off rather than running uncapped.
- **Prices are paid-tier on purpose.** The cap uses paid-tier prices even though we run on the free tier, so it still holds if billing is turned on.

**Latency.**
- There is one LLM call per description, with minimal thinking and a capped output; it took about 2.4 s on the brief's example.
- The 20 s timeout is below the route's 30 s `maxDuration`, so our own fallback message fires before the platform kills the request.
- Everything after intake (calculation, re-calculation as assumptions change) runs locally in the browser in milliseconds.
- Shared reports are cached (`"use cache"`, `cacheLife("days")`), so popular links don't hit the database.

## Handling 10,000 reports a day

10,000 reports a day averages about 7 a minute, maybe 10× that at a Hacker News peak. The engine and the share pages already cope: calculation runs in the browser, and share pages are cached. Here is what would break first, and what I'd change:

1. **The LLM budget is the real limit.**
   - At the worst-case reservation of about $0.017 a call, $5 covers roughly 300 intake calls a day.
   - If half of 10,000 reports use the text box, that's 5,000 calls: about $83/day at the worst-case reservation, and much less at real usage.

   Changes:
   - Move to a paid Gemini tier, with its own rate limits checked.
   - Raise the cap deliberately, with alerting at 50% and 80% of it.
   - Make the reservation less pessimistic (count tokens with the provider's token-count endpoint instead of the byte bound).
   - Cache results for identical descriptions, such as the example text people paste.
   - Add a second provider as a fallback when the first is overloaded.
2. **Rate-limit table growth.**
   - `rate_limits` gets one row per IP per window, and nothing deletes old rows yet.
   - Add a scheduled `delete … where window_start < now() - interval '2 days'` (Supabase cron), or move the counters to Redis or Upstash with TTLs.
3. **Shared IPs.** Fixed per-IP windows punish offices and universities behind one NAT, and let about 2× the limit through at window edges. Use a sliding window and a per-session token on top of the IP.
4. **Email volume.**
   - Each lead sends one email.
   - Check the Resend plan's daily sending limit against the expected lead rate, and send from a queue (a retry with the same idempotency key) instead of inside the request.
   - Add a bounce/complaint webhook so the sending domain stays healthy.
5. **Database writes.**
   - 10,000 report rows a day is small for Postgres (about 3.6M a year).
   - Add an index on `created_at` for analytics, plus a retention policy for reports nobody has opened in a year.
   - Watch Supabase's connection and row limits on the plan.
6. **Price freshness.** With more traffic, stale prices are a bigger risk.
   - A nightly job could fetch each pricing page and flag changes for a human to review; prices are never auto-applied.
   - It would then re-run saved reports for the price-drop alerts users signed up for.
7. **Observability.**
   - Today there are only structured logs (timings, token counts, failure kinds, never user text or emails).
   - At this scale I'd add metrics for intake success rate, fallback reasons, p95 latency and daily spend, plus an alert when the cap is close.
