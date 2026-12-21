# Tests

Run all tests: `npm test` (watch mode: `npm run test:watch`). CI runs them on every push to `main`, after lint and type-check.

Engine tests use **made-up round prices** (`tests/engine/fixtures.ts`), not the real catalog, so every expected number can be checked by hand and tests don't change when real prices do.

## Cost engine

| File | Test | What it covers |
|---|---|---|
| tests/engine/pricing.test.ts | prices input and output tokens per 1M | Basic per-request cost |
| tests/engine/pricing.test.ts | prices cache hits at the read price and misses at the write price | Caching math with a hit rate |
| tests/engine/pricing.test.ts | ignores a discount the model doesn't offer instead of treating it as free | Missing price = lever unavailable, never $0 |
| tests/engine/pricing.test.ts | uses the cheaper single discount when cache and batch don't stack | Providers where the two discounts don't combine |
| tests/engine/pricing.test.ts | applies batch prices only to the batchable share | Batch math |
| tests/engine/analyze.test.ts | computes the baseline and finds nothing to save on an efficient line | Baseline; honest "no savings" result |
| tests/engine/analyze.test.ts | only recommends models whose tier meets the quality requirement | Tier filtering per task type and quality |
| tests/engine/analyze.test.ts | **does not double-count: caching is priced on the recommended model, and levers add up to the total** | Lever order; savings sum to baseline − optimized; a naive calculation would overstate |
| tests/engine/analyze.test.ts | does not claim caching or batch savings the user already gets | "Already using caching / batch" checkboxes |
| tests/engine/analyze.test.ts | applies batch pricing to the batchable share only | Batch lever in the pipeline |
| tests/engine/analyze.test.ts | routes the assumed easy share to a small model when the user must stay frontier | Routing lever and its split |
| tests/engine/analyze.test.ts | never reports a negative saving when caching would cost more | Cache-write premium with low hit rate |
| tests/engine/analyze.test.ts | recommends the cheapest model AFTER caching and batch, matching the comparison table | Choice uses the cost the user would really pay (regression test for a bug found in a sanity check with real prices) |
| tests/engine/analyze.test.ts | throws on a model that isn't in the catalog | Unknown model input |
| tests/engine/analyze.test.ts | adds up lines, annualises savings and adds Meterline's discount separately | Report totals; 20% Meterline discount kept apart |

## Results and saved reports

| File | Test | What it covers |
|---|---|---|
| tests/report/report.test.ts | is 'large' (offer Meterline) only above $1,000/month saved | Meterline call-out threshold |
| tests/report/report.test.ts | is 'small' (say so honestly) below $50/month saved, including no saving at all | Honest "already efficient" state |
| tests/report/report.test.ts | splits model-change savings into downgrade vs routing and adds up to the total saving | Lever chart totals; no double-counting across lines |
| tests/report/report.test.ts | re-runs the engine on the inputs and records names and the oldest price date | Saved reports use server-side numbers, not the browser's |
| tests/report/report.test.ts | refuses a workload that names a model not in the catalog | Bad input to the save endpoint |
| tests/report/report.test.ts | makes 10-character alphanumeric slugs that differ each time | Public report URLs |
| tests/report/report.test.ts | skips biased bytes (248-255) instead of folding them into the alphabet | Slugs are uniformly random |
| tests/report/report.test.ts | accepts the defaults and rejects shares outside 0–100% | Assumption validation |

## Lead capture and email

| File | Test | What it covers |
|---|---|---|
| tests/leads/leads.test.ts | accepts an email alone and turns empty optional fields into null | Only email is required; blanks stored as "not given" |
| tests/leads/leads.test.ts | rejects a bad email, an unknown spend band and over-long fields | Lead form validation on the server |
| tests/leads/leads.test.ts | leads with the annual saving and links to the report | Transactional email content |
| tests/leads/leads.test.ts | is honest when there is little to save, and mentions the call only if asked | Email matches the results page's honesty rule |
| tests/leads/leads.test.ts | uses real engine output without crashing | Email builder works on engine results |
| tests/leads/leads.test.ts | escapes HTML special characters | Safe HTML email |
| tests/leads/leads.test.ts | posts to Resend with the key in the header and an idempotency key | Email API call shape; no duplicate sends on retry |
| tests/leads/leads.test.ts | reports a rejected send and a network failure instead of throwing | A failed email never loses the lead |

## Data and persistence

| File | Test | What it covers |
|---|---|---|
| tests/catalog/integrity.test.ts | every model has an https source URL and a YYYY-MM-DD checked date | Every price traces to a dated source |
| tests/catalog/integrity.test.ts | model ids are unique | No duplicate catalog entries |
| tests/catalog/integrity.test.ts | prices are positive finite numbers | No zero/negative/NaN prices |
| tests/catalog/integrity.test.ts | every source URL is listed in PRICING_SOURCES.md | Code and the sources doc can't drift apart |
| tests/catalog/integrity.test.ts | discounted prices are never above the normal price | Catches a cache/batch price typed into the wrong field |
| tests/catalog/integrity.test.ts | every tiered model exists in the price catalog, for all six task types | No tier placement without a price |
| tests/catalog/integrity.test.ts | follows the MODEL_TIERS.md rules: every model is placed somewhere, and only OpenAI, Anthropic and Google models are tier 1 | The cautious cap on other providers can't be undone by accident (checked it fails if Mistral Large 4 is set to tier 1) |
| tests/catalog/integrity.test.ts | every catalog model has a leaderboard entry (a score or an explicit null), and the leaderboard is cited in MODEL_TIERS.md | A new model can't skip the leaderboard check, and the code and doc can't drift apart |
| tests/catalog/integrity.test.ts | scoreTier bands are measured from the best score, and no score means tier 3 | The 10/20-point bands, including the exact edges |
| tests/catalog/integrity.test.ts | takes the lower of the two tiers and never adds a model the provider didn't list | "Both must agree": the leaderboard can only move a model down |
| tests/catalog/integrity.test.ts | a model never ends up above its provider tier in the shipped table | Same rule, checked on the real table |
| tests/workload/storage.test.ts | restores exactly what was saved | Form state survives reloads |
| tests/workload/storage.test.ts | restores unfinished lines too, so one incomplete line doesn't wipe the others | Drafts survive reloads (regression test for a bug found by hand) |
| tests/workload/storage.test.ts | returns null for corrupt JSON or data that isn't shaped like a workload | Bad saved state falls back to defaults |
| tests/workload/storage.test.ts | restores labels for lines that still exist and drops labels of deleted lines | "AI guess" labels survive reloads (bug found by hand) |
| tests/workload/storage.test.ts | ignores corrupt or wrongly shaped saved labels | Bad saved labels are ignored |
| tests/workload/merge.test.ts | keeps lines the user filled in and adds the extracted ones after them | AI intake adds to the form instead of replacing it |
| tests/workload/merge.test.ts | replaces an untouched starter line instead of keeping it as an empty extra | No empty leftover form after intake |
| tests/workload/merge.test.ts | stops at the line limit and reports how many didn't fit | 10-line limit respected |

## LLM output validation

| File | Test | What it covers |
|---|---|---|
| tests/intake/parse.test.ts | accepts valid output and turns it into workload lines with inferred markers | Happy path, using the brief's example workload |
| tests/intake/parse.test.ts | rejects output that is not JSON | Model replies with prose instead of JSON |
| tests/intake/parse.test.ts | rejects output that breaks the schema: out-of-range share, wrong enum, missing field, no lines | Schema validation in code, not trusting the provider |
| tests/intake/parse.test.ts | reports text that isn't a workload (e.g. a song) instead of filling the form | Regression test for a bug found by hand: a song produced a made-up workload |
| tests/intake/parse.test.ts | clears a model id that isn't in the price catalog, so the user has to choose | Made-up model ids never reach the engine |
| tests/intake/parse.test.ts | stops the description from closing its tag to pose as instructions | Prompt-injection wrapping |
| tests/intake/gemini.test.ts | extracts the output text and token usage from a completed interaction | Response parsing; key in header not URL; `store: false` |
| tests/intake/gemini.test.ts | reports rate limiting, HTTP errors and cut-off answers as failures, keeping usage when given | Every failure leads to the manual-form fallback |
| tests/intake/gemini.test.ts | turns a timeout into a failure instead of hanging | Timeout handling |

## Abuse protection and cost bounds

| File | Test | What it covers |
|---|---|---|
| tests/guards/guards.test.ts | rejects text that is too short, too long, or not text, and trims what it accepts | Input length limit |
| tests/guards/guards.test.ts | bounds input tokens by UTF-8 bytes, not characters | Worst-case token estimate without a tokenizer |
| tests/guards/guards.test.ts | reserves a worst case that is never below the actual cost of a capped call | Spend-cap reservation is safe |
| tests/guards/guards.test.ts | takes the first x-forwarded-for entry and never exposes the raw IP in the hash | Per-IP key for rate limiting; IP privacy |
| tests/guards/guards.test.ts | turns the AI intake off when a price or the cap is missing, instead of guessing | Fails closed on missing config |
| tests/guards/guards.test.ts | never allows a daily cap above the brief's $5 | Cap clamped in code |

The rate-limit and spend-cap SQL functions (`supabase/migrations/`) were tested by hand against a local Postgres 16: the cap refuses a reservation that would exceed it and allows one exactly at it, the rate limit blocks the call over the limit, and the public `anon` role can't call either function. The lead endpoint was also tested by hand against the real database (bad email → 400, honeypot → fake success with nothing stored, valid lead → report and lead rows saved, email and company absent from the public page), and the generated share image was checked visually. The 2026-12-19 migration (report snapshot columns) was run on the same local Postgres: it applies cleanly, and an insert without the new columns is refused.
