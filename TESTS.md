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
| tests/engine/analyze.test.ts | throws on a model that isn't in the catalog | Unknown model input |
| tests/engine/analyze.test.ts | adds up lines, annualises savings and adds Meterline's discount separately | Report totals; 20% Meterline discount kept apart |

## Data and persistence

| File | Test | What it covers |
|---|---|---|
| tests/catalog/integrity.test.ts | every model has an https source URL and a YYYY-MM-DD checked date | Every price traces to a dated source |
| tests/catalog/integrity.test.ts | model ids are unique | No duplicate catalog entries |
| tests/catalog/integrity.test.ts | prices are positive finite numbers | No zero/negative/NaN prices |
| tests/catalog/integrity.test.ts | every tiered model exists in the price catalog, for all six task types | No tier placement without a price |
| tests/workload/storage.test.ts | restores exactly what was saved | Form state survives reloads |
| tests/workload/storage.test.ts | restores unfinished lines too, so one incomplete line doesn't wipe the others | Drafts survive reloads (regression test for a bug found by hand) |
| tests/workload/storage.test.ts | returns null for corrupt JSON or data that isn't shaped like a workload | Bad saved state falls back to defaults |

## LLM output validation

_Added on Day 3 with the intake feature (at least 2 tests)._
