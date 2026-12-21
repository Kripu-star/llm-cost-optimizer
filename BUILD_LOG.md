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

## Day 4 — 2026-12-19
**Hours worked:** 3

**Shipped today:** The price catalog: 20 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and Together, each with input, output, cache and batch prices copied from the provider's official pricing page and dated, plus PRICING_SOURCES.md with the judgment calls (standard tier only, DeepSeek at peak prices, Mistral batch prices computed from the documented 50%). Two new integrity tests: every price's source URL must appear in PRICING_SOURCES.md, and a discounted price can never be above the normal price. The results page: three headline numbers, a chart of where the savings come from, one card per workload line with the recommended model, the reason and the top three alternatives, and a "how we calculated this" section. The routing share (30%) and cache hit rate (70%) are shown and editable, and survive a reload. The page also says honestly when the saving is under $50/month and points out Meterline when it is over $1,000/month. Reports are saved only when you click Share, then served at a public /r/<id> link (10 random characters) that shows the saved numbers and the price date. Wrote up my first customer conversation. Had two more, about 30 minutes each over social media chat: a solo AI developer spending $20–100/month and a startup CTO spending $1,000–5,000/month. Both said, like my first, that a cheaper model needing retries isn't cheaper, and the CTO would only take a call for a 10–20% cut with no operational risk.

**Learned:** From the customer conversation: a cheaper model that needs 3–4 retries isn't actually cheaper, and he would test every scenario himself before switching, so the results should say "worth testing", show their assumptions and not promise a number. My tool doesn't model retries yet; that goes in the README as a known limitation. From the price pages: every provider structures discounts differently (OpenAI charges for cache writes, Together's batch discount only covers audio models, DeepSeek has peak and off-peak prices), so the catalog has to say exactly which price was used. For short random IDs, taking random bytes modulo 62 slightly favours some characters; rejection sampling keeps every character equally likely.

**Stuck on:** Checking the results with real prices, I found the tool recommending Mistral 5 Nano ($9.90/month) while its own comparison table showed GPT-6 Luna cheaper ($8.28). The model was being chosen on list price, but the table included caching and batch discounts. Fixed by choosing on the final cost after all discounts, and added a regression test that I watched fail before the fix. The chart showed "Batch API 0%" for a tiny but real saving; it now shows "<1%". Saving a report failed until I ran the new database migration in Supabase.

**Tomorrow:** Email form under the results (with a Meterline call option for big savings), sending the report by email, share images for /r/ links, Lighthouse check. Fill in the model quality tiers so the tool can recommend switches.

## Day 5 — 2026-12-20
**Hours worked:** 4

**Shipped today:** Lead capture. Under the results there is now an email form that changes with the size of the saving: over $1,000/month it offers a call with Meterline (an unticked opt-in box), $50–$1,000 it offers "email me this report" with optional price alerts, and under $50 it becomes "tell me when prices drop for my stack". Only the email is required; company, role and spend band are optional. The leads API validates every field with Zod, rate limits each IP (3 per minute, 10 per day), uses a hidden honeypot field instead of a CAPTCHA (bots get a fake success and nothing is stored), saves the report and the lead in separate tables and never logs the email address. The report email goes through Resend and is best effort: if sending fails or isn't configured, the lead is still saved and the page shows the report link instead. Every shared /r/ link now has an Open Graph / X card image showing the yearly saving ("Save $6,010 a year"), with the figure in the link title too; shared reports are marked noindex. 60 tests passing. Tested against the real Supabase (bad email, honeypot, a real lead, no email or company leaking onto the public page), then went through the whole site by hand: all three savings sizes, the share link in a private window, a missing report, AI fill, keyboard only, dark mode and phone width. Lighthouse mobile (PageSpeed Insights, run on 21 Dec): 100 Performance, 100 Accessibility, 100 Best Practices, 100 SEO.

**Learned:** Open Graph images in Next.js are drawn by Satori, which only understands inline styles and flexbox, so the card is built differently from the rest of the UI. A Lighthouse run in my normal Chrome profile scored 81 for Performance, and Lighthouse itself said Chrome extensions slowed the load; the clean PageSpeed Insights run scored 100. So a score only means something if you know what it was measured with. Resend can only send from a domain you have verified, so a working email form needs DNS setup, not just an API key.

**Stuck on:** The Share button was invisible on the dark "large saving" panel (dark text on a dark background); fixed by making its border and text follow the surrounding text colour. The shared report page jumped from h1 to h3, which screen readers announce as a skipped level; added a hidden h2. The PageSpeed Insights API ran out of its free daily quota, so I ran it on the website instead. Emails are not sent yet because I don't have a verified domain on Resend; leads are saved and the link is shown in the meantime.

**Tomorrow:** Fill in the model quality tiers so the tool can recommend model switches. README (decisions, screenshots, quick start, environment variables, demo video) and ARCHITECTURE (diagram, data flow, cost and scale limits). Finish the remaining required docs.

## Day 6 — 2026-12-21
**Hours worked:** 4

**Shipped today:** Model quality tiers. Each model's tier is placed from how its provider describes it, then checked against an independent leaderboard (Artificial Analysis Intelligence Index): the final tier is the lower of the two, so the leaderboard can only move a model down, never up. That moved four models (Mistral Large 4, Mistral 5 Flash, DeepSeek V4 Pro, GLM-5.3) from tier 2 to tier 3. New tests check that every model has a leaderboard entry and that the shipped tiers are never higher than the provider's placement; 65 tests passing. The results now tell users to treat a model switch as worth testing on their own prompts, not a promise. Wrote the README (screenshots, quick start, environment variables, nine decisions), ARCHITECTURE (diagram, data flow, cost bounds, a plan for 10,000 reports a day), GTM, UNIT_ECONOMICS, RETRO, LANDING_COPY and METRICS, and wrote up my second and third customer conversations. Took the screenshots and recorded the demo video. While recording, found that a workload with no model showed the first model in the list as if it were chosen; added a "Choose a model…" placeholder and pushed the fix.

**Learned:** Leaderboards don't all allow automated access (LMArena blocked it), and the same leaderboard's scores change between versions: a provider page quoted GLM-5.3-Flash at 57 on an older Artificial Analysis version, while the current one gives 26. So I only use the leaderboard's own current numbers, with the date. Combining the provider's placement with the leaderboard changed real recommendations: for a Claude Fable chat workload at "good enough", the tool went from suggesting Mistral 5 Flash ($49) to GPT-6.2 Sol ($614), which is the more defensible answer. Writing UNIT_ECONOMICS showed that acquisition cost isn't the constraint; the number of high-spend teams who run a report is.

**Stuck on:** My first results screenshot showed $1,746 instead of $1,243: the browser tab had been opened before the tiers were deployed, so it was still calculating with the old code. A hard reload fixed it; shared links were always right because the server recalculates them. Two of my conversations are written as my paraphrase because I didn't save the exact messages. Most people I reached spend under $100/month, so only one interviewee is near Meterline's target.

**Tomorrow:** Submitted. Next, if I continue: model retries and quality loss (every interviewee raised it), add the analytics events from METRICS.md, and reach more teams spending over $1,000/month.
