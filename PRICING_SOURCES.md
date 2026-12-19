# Pricing sources

Every price used by the engine (`src/lib/catalog/models.ts`), with the official URL and the date it was checked.
All prices are USD per 1M tokens, standard (global, short-context) tier, unless a line says otherwise.
Each number was copied from the provider's own pricing page on the date shown. The URL is the final address after any redirect.

## OpenAI
Page: https://developers.openai.com/api/docs/pricing (platform.openai.com/docs/pricing redirects here)
- gpt-6.3-astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.1-terra: input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6-luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (cached input / 30m write): astra $0.40 / $10.00 · sol $0.10 / $2.50 · terra $0.05 / $1.25 · luna $0.01 / $0.125 — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Batch (input / output / cached input): astra $4.00 / $20.00 / $0.20 · sol $1.00 / $5.00 / $0.05 · terra $0.50 / $2.50 / $0.025 · luna $0.05 / $0.25 / $0.005 — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Caching + batch stack: **yes**. The Batch table lists its own cached-input prices.
- Long context: above 272,000 input tokens, "Long" rates apply to the whole request (2× input; output astra $60 / sol $15 / terra $7.50 / luna $0.75).
- Also on the page, not used: a 12h cache write at 2.5× input; Fast/Ultrafast tiers; background requests 30–40% off; +10% for regional processing.

## Anthropic
Page: https://platform.claude.com/docs/en/about-claude/pricing
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 (prompts up to 100,000 tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Prompt caching (5m write / read): Fable 5.2 $10 / $0.20 · Opus 5.5 $5 / $0.20 · Sonnet 5.5 $2.50 / $0.10 · Haiku 5.5 $0.125 / $0.01 — https://platform.claude.com/docs/en/about-claude/pricing#prompt-caching — checked 2026-12-19
- Batch (input / output), a 50% discount: Fable 5.2 $4 / $20 · Opus 5.5 $2 / $10 · Sonnet 5.5 $1 / $5 · Haiku 5.5 $0.05 / $0.25 — https://platform.claude.com/docs/en/about-claude/pricing#batch-processing — checked 2026-12-19
- Caching + batch stack: **yes**. The page says: "Cache multipliers stack with other pricing modifiers, including the Batch API discount".
- Long context: Haiku 5.5 prompts over 100,000 tokens cost $0.50 / $2.50 (cache $0.625 write / $0.05 read; batch $0.25 / $1.25). Other 4.6+ models charge standard prices across the full 1M context.
- Also on the page, not used: a 1h cache write at 2× input; ×1.1 for US-only `inference_geo`; Fast mode prices.

## Google (Gemini)
Page: https://aistudio.google.com/docs/pricing (ai.google.dev/gemini-api/docs/pricing redirects here). Paid tier.
- gemini-4-carbon: input $4.00 / output $20.00 per 1M tokens (output includes thinking tokens) — https://aistudio.google.com/docs/pricing#gemini-4-carbon — checked 2026-12-19
- gemini-4-neon: input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-neon — checked 2026-12-19
- gemini-3.8-flash: input $0.75 / output $3.75 per 1M tokens **through 2026-12-31**; $1.50 / $7.50 from 2027-01-01 — https://aistudio.google.com/docs/pricing#gemini-3.8-flash — checked 2026-12-19
- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite — checked 2026-12-19
- Context caching (read price per 1M): carbon $0.20 · neon $0.15 · 3.8-flash $0.075 (→ $0.15 in 2027) · 3.5-flash-lite $0.03 — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Carbon and Neon: "Implicit caching only". There is no separate write price today, so writes cost the normal input price.
  - 3.8-flash and 3.5-flash-lite also list a storage price for explicit caching: $0.50 (→ $1.00) and $1.00 per 1M tokens per hour. Not modelled.
- Batch (input / output / caching): carbon $2.00 / $10.00 / $0.10 · neon $1.50 / $7.50 / $0.075 · 3.8-flash $0.375 / $1.875 / $0.0375 (→ $0.75 / $3.75 / $0.075 in 2027) · 3.5-flash-lite $0.15 / $1.25 / $0.015 — https://aistudio.google.com/docs/pricing — checked 2026-12-19
- Caching + batch stack: **yes**. The Batch tables list their own caching price.
- Coming change: "Starting January 12, 2027, cache writes on all Gemini 4 models cost 1.25x your service tier's base input rate" (warning at the top of the page).
- Long context: none of the four models above lists a prompt-length tier.

## Mistral
Page: https://docs.mistral.ai/inference/pricing ("View API pricing" on mistral.ai/pricing links here). Prices in USD (the page also has a EUR toggle).
- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral 5 Flash: input $0.21 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral 5 Nano: input $0.105 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Prompt caching (cached input): Large 4 $0.07 · 5 Flash $0.025 · 5 Nano $0.0125. No write surcharge is documented — https://docs.mistral.ai/inference/pricing and https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-19
- Batch: "a 50% discount" — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-19. The pricing page's Batch toggle is filled in by JavaScript, so per-model batch prices are **computed** as 50%: Large 4 $0.35 / $1.05 · 5 Flash $0.105 / $0.30 · 5 Nano $0.0525 / $0.15
- Caching + batch stack: **not stated** anywhere I found, so treated as not stacking.
- Note: the FAQ on mistral.ai/pricing still says "Mistral Large costs $0.5 /M tokens in and $1.5 /M tokens out". That disagrees with the docs table, which I treated as authoritative.

## DeepSeek
Page: https://api-docs.deepseek.com/quick_start/pricing/
- deepseek-v4-pro (DeepSeek-V4-Pro-0813): input $1.32 / output $3.96 per 1M tokens (peak; cache miss) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-flash (DeepSeek-V4.1-Flash-1214): input $0.3 / output $1.2 per 1M tokens (peak; cache miss) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- Prompt caching (cache-hit input, peak): v4-pro $0.044 · flash $0.006. Caching is automatic with no write surcharge (a miss costs the normal input price) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- Batch: no batch API on the pricing page.
- Off-peak: "Off-peak rates are half of the peak rates." Peak is 01:00–04:00 and 06:00–10:00 UTC, Mon–Fri. Off-peak prices: v4-pro $0.66 / $1.98 (hit $0.022); flash $0.15 / $0.6 (hit $0.003). Not modelled.
- Only two models are offered, so DeepSeek has no third size.

## Open-weight (hosted)
Host: Together AI. Page: https://www.together.ai/pricing (serverless table, global prices; the US geo-pinned rows cost more and are not used).
Groq was checked first, but https://groq.com/pricing showed no per-model price table on 2026-12-19, so it is not used.
- Kimi K3.1 Pro: input $2.00 / output $10.00 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- GLM-5.3: input $1.26 / output $3.96 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- GLM-5.3-Flash: input $0.15 / output $0.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- Prompt caching (cached input): Kimi K3.1 Pro $0.20 · GLM-5.3 $0.234 · GLM-5.3-Flash $0.03. No write price is listed — https://www.together.ai/pricing — checked 2026-12-19
- Batch: **no discount for these models**. Batch docs: "Selected serverless models run at 50% off batch rates", listing only openai/whisper-large-v3 and nvidia/parakeet-tdt-0.6b-v3; "Models not listed run at standard rates." — https://docs.together.ai/docs/inference/batch/overview — checked 2026-12-19
- Other small options on the same page: Qwen3.5 9B $0.17 / $0.25 (no cached price listed); MiniMax M3.1 Flash $0.15 / $0.60 (cached $0.015).

## Intake LLM (used by this app itself)
- gemini-3.5-flash-lite (paid tier): input $0.30 / output $2.50 per 1M tokens (output includes thinking tokens) — https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite — checked 2026-12-19
- These are the prices used for the $5/day spend-cap estimate (`LLM_INPUT_PRICE_PER_M`, `LLM_OUTPUT_PRICE_PER_M`). The deploy uses the free tier, so real spend is $0, but the cap still counts as if it were paid.
- On the free tier, the page says "Content used to improve our products". The paid tier says content is "not used". The intake box warns users about this.

## Judgment calls (for the README Decisions section)
1. **Standard tier only.** The engine uses standard short-context prices. Long-context surcharges (OpenAI above 272k input tokens, Haiku 5.5 above 100k) are noted above but not modelled. A workload with prompts that large would be under-priced on those models.
2. **Cache write = the 5-minute (Anthropic) or 30-minute (OpenAI) write price.** That's the default cache lifetime, and the longer-lived writes cost more.
3. **DeepSeek at peak prices.** Peak is the list price; off-peak is a time-of-day discount we can't assume a workload gets.
4. **Mistral batch prices are computed** from the documented 50% discount, because the per-model batch numbers aren't in the page's HTML.
5. **Gemini 3.8 Flash doubles in price on 2027-01-01.** The catalog uses today's price; re-check it after New Year.
6. **Open-weight host = Together,** because Groq's pricing page showed no price table when checked.
