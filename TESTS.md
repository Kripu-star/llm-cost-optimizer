# Tests

Run all tests: `npm test` (watch mode: `npm run test:watch`).

| File | Test | What it covers |
|---|---|---|
| tests/catalog/integrity.test.ts | every model has an https source URL and a YYYY-MM-DD checked date | Every price traces to a dated source |
| tests/catalog/integrity.test.ts | model ids are unique | No duplicate catalog entries |
| tests/catalog/integrity.test.ts | prices are positive finite numbers | No zero/negative/NaN prices; missing = lever not offered |
| tests/catalog/integrity.test.ts | every tiered model exists in the price catalog, for all six task types | No tier placement without a price |
