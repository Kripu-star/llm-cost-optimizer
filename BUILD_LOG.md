# Build log

<!-- One entry per day, all 6 days. Exact format from the brief:

## Day N — YYYY-MM-DD
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

Day off: still write the entry, Hours worked: 0 and a one-line reason. -->

## Before Day 1 — 2026-12-15
**Hours worked:** 1

**What I did:** Read the brief and the role description. No code.

## Day 1 — 2026-12-16
**Hours worked:** 4

**Shipped today:** Planned the stack (Next.js + TypeScript, Supabase, Resend, Vercel), data model and a day-by-day schedule. Scaffolded the app with ESLint, Vitest and a GitHub Actions CI workflow (lint, type-check, tests). Added the engine types and an empty price catalog with 4 integrity tests that block any price without a dated official source. Wrote the Supabase migration: 4 tables with RLS on and no policies, plus atomic SQL functions for the $5/day LLM spend cap and per-IP rate limiting. Created the Supabase project and checked with curl that the publishable key returns [] for both reports and leads even when a row exists. Added outlines for all required Markdown files. For customer research, built a Google Form (how people pay, spend band, providers, task types, whether they use caching/batch/routing, what would make them trust a savings recommendation, and an optional contact handle for a follow-up chat) and drafted outreach messages for WhatsApp groups and r/LLMDevs.

**Learned:** Prompt caching: the repeated start of a prompt (system prompt, shared context) can be billed at a much lower cache-read price, but only if the prefix matches exactly. I pay for Claude Code and had never heard of it, which makes me think the results page has to explain each lever in plain words, not just show a number. The spend-cap function is safe under concurrent calls not just because UPDATE locks the row, but because Postgres re-checks the WHERE condition after getting the lock, so the check and the write are one step. Supabase's Table editor runs as an admin role and bypasses RLS, so it can't be used to test RLS. Talking to Supabase over its HTTP Data API avoids running out of Postgres connections from serverless functions.

**Stuck on:** CI would have failed because Next.js generates route types into the gitignored .next folder; fixed by running `next typegen` before `tsc`.

**Tomorrow:** Cost engine (baseline, model change, caching, batch, Meterline discount) with at least 5 tests, including the no-double-counting test. Workload form that survives a page reload. Start checking prices for PRICING_SOURCES.md. Share the form, ask groups for intros to people at startups using LLM APIs, and book the first conversation. Most of my WhatsApp contacts are students spending under $100/month, so I need intros to people with real spend.

## Day 2 — 2026-12-17
**Hours worked:** 4

**Shipped today:** Cost engine: per-request pricing with caching (hit rate, cache-write premium) and batch, then a lever pipeline that applies model change (downgrade or routing, whichever is cheaper), caching, then batch, so each saving is measured on the result of the previous step and they add up exactly to the total. Meterline's 20% shown separately. Added "already using caching / batch" checkboxes so the tool doesn't claim savings people already get (one of my 3 form responders, a tech lead, already uses caching). Made routing share and cache hit rate engine inputs, to be shown and editable on the results page. 21 tests passing, including the no-double-counting test, which I checked fails if caching is priced on the old model. Multi-line workload form with inline errors, saved to localStorage. Got 3 form responses.

**Learned:** Downgrade and routing are alternatives for the same traffic, so adding both savings would double-count. "Is this data OK to save?" and "Is this data ready to calculate?" are different questions and need different schemas. A hydration warning listing only `fdprocessedid` attributes comes from a browser extension, not from my code. Form results: 2 of 3 had never heard of caching or batch, and when asked what would make them trust a savings number, two said actual results or a trial and the third said feedback, reviews and logs.

**Stuck on:** Testing by hand, I found that a second workload disappeared after reload: restoring used the strict schema, so one unfinished line (no model chosen yet) threw away all saved lines. Fixed with a separate draft schema for restoring, plus a regression test. Dropdown options were unreadable in dark mode (white on white); fixed with `color-scheme: light dark`. None of my 3 form responders is a good fit for a customer conversation yet: two students on subscriptions or free tiers, and a tech lead whose company pays.

**Tomorrow:** Plain-English intake: rate limit, input length limit and the $5/day spend cap first, then the LLM call with schema validation and fallback to the manual form. At least 2 LLM-output validation tests. First Vercel deploy, only after the guards are in. Decide the intake LLM provider and fill in prices for PRICING_SOURCES.md and MODEL_TIERS.md. DM the tech lead and ask for intros to people with real API spend.

## Day 3 — 2026-12-18
**Hours worked:** 4

**Shipped today:** Abuse protection before going public: input length limit (10–2000 characters), per-IP rate limit (5 per minute, 20 per day, IPs stored only as an HMAC hash), and a $5/day LLM spend cap that reserves the worst-case cost of each call in Postgres before calling and settles the real cost afterwards. Everything fails closed: no prices, no key or no database means no AI call, and the cap is clamped to $5 in code. Plain-English intake on Google's Gemini Interactions API: one Zod schema is sent to the model as JSON Schema and also validates its answer in code; estimated fields are marked "AI guess" and stay marked until edited (also after a reload); any failure falls back to the manual form with a clear message. Intake adds to existing workloads instead of replacing them, with Undo. Ran 11 break tests (songs, gibberish, prompt injection, units, Hinglish, unknown models, rate limit, AI turned off) and fixed what failed. 41 tests passing. First deploy on Vercel: https://llm-cost-optimizer-jade.vercel.app/

**Learned:** Measure before changing things: I spent several rounds raising timeouts before timing requests directly showed that gemini-4-hydrogen was overloaded (503 "high demand", 50 seconds for a two-word reply). gemini-3.5-flash-lite did the same job correctly in about 2.4 seconds. A schema only guarantees the shape of an answer, not that it's true: requiring at least one workload line made the model invent a workload for a song. Prompt wording matters: "if the user mentions a system prompt…" was read as a hint, and the model invented prefix shares, which would have become invented caching savings; "above 0 ONLY if…, otherwise it must be 0" fixed it. Fixed-window rate limits can let about twice the limit through when a burst straddles a window boundary. On Gemini's free tier, inputs may be used to improve Google's products, so the intake box warns users. 

**Stuck on:** The intake failed in three different ways before it worked: a 400 because the model doesn't support `thinking_level: "minimal"`, then timeouts at 15 s and 45 s, then the overload diagnosis and the model switch. Break testing found a song and a Hindi nursery rhyme filling the form with a made-up workload; fixed by adding `isWorkloadDescription` so the model can refuse. Also fixed a requirement for top quality being quietly downgraded to "cheapest". Hit my own 20-per-day rate limit while testing. 

**Tomorrow:** Results page: headline numbers, per-line breakdown with a reason, top-3 comparison, lever chart, the over-$1k and under-$50 states. Save reports to Supabase and give each one a public /r/<id> page. Fill in the model catalog, PRICING_SOURCES.md and MODEL_TIERS.md, because the engine needs real prices. Customer conversations.
