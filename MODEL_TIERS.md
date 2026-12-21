# Model quality tiers

Tier 1 = frontier · Tier 2 = good enough · Tier 3 = cheapest that works.
Quality requirement → allowed tiers: "must stay frontier" → 1 · "good enough is fine" → 1–2 · "cheapest that works" → 1–3.
A model not listed for a task type is never recommended for it.

All placements checked on 2026-12-21 against the pages linked below. The code is [`src/lib/catalog/tiers.ts`](src/lib/catalog/tiers.ts) (provider tiers and how they combine) and [`src/lib/catalog/leaderboard.ts`](src/lib/catalog/leaderboard.ts) (scores).

## The rule: two sources must agree

A model's tier is the **lower** of two independent tiers:

- **A. Provider tier:** how the provider itself positions the model on its official model page.
- **B. Leaderboard tier:** its score on the [Artificial Analysis Intelligence Index v5.1](https://artificialanalysis.ai/leaderboards/models), an independent leaderboard that providers quote in their own launch material (Together's GLM-5.3 pages cite it).

The provider decides **which task types** a model is listed for. The leaderboard can only move a model **down**, never up and never into a new task type.

### A. Provider tier

No official source ranks one provider's models against another's, so this step only uses each provider's own words:

1. **Tier from the provider's own words.** Flagship / most capable → 1. Balanced / everyday → 2. High-volume / cost-efficient → 3.
2. **Second-best models get tier 1 only for what they are named for.** Claude Opus 5.5 ("agentic coding") is tier 1 for code generation and agentic work. Gemini Neon ("frontier-level… software engineering") is tier 1 for code generation. Both are tier 2 for everything else.
3. **Mistral, DeepSeek and Together models are capped at tier 2.** Nothing official compares them with the OpenAI, Anthropic and Google flagships.
4. **Tier 3 models are listed for code generation or agentic work only if the provider names that use.** Otherwise they are listed only for chat, classification / extraction, summarisation and RAG / Q&A.

### B. Leaderboard tier

Bands are measured from the best score among our models (today Claude Fable 5.2, 62), so they move with the leaderboard instead of using a fixed number:

| Score | Leaderboard tier |
|---|---|
| within 10 points of the best (today ≥ 52) | 1 |
| within 20 points of the best (today ≥ 42) | 2 |
| lower | 3 |
| no score on the current index | 3 (no independent evidence) |

I used round numbers (10 and 20 points), not cut-offs tuned to land between particular models. Scores are copied from Artificial Analysis only, never from a provider's page: index versions differ (Together quotes GLM-5.3-Flash at 57 on v4.1.1, while v5.1 gives 26).

LMArena, the other widely used leaderboard, blocks automated access, so I couldn't fetch and cite it.

## Where each placement comes from

"Provider" = provider tier (A), "Score" = Intelligence Index v5.1 (B), "Final" = the lower of the two. "—" means no score on the current index.

| Model | Provider | Score | Final | Not listed for | Provider's description (short quote) | Source |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra | 1 | 61 | **1** | — | "our flagship model for complex reasoning and coding" | [OpenAI models](https://developers.openai.com/api/docs/models) |
| GPT-6.2 Sol | 2 | 54 | **2** | — | "balance intelligence and cost"; "everyday work, from coding to powering agents" | [OpenAI models](https://developers.openai.com/api/docs/models) |
| GPT-6.1 Terra | 3 | 47 | **3** | Code generation | "A fast, efficient model for … precise computer use, and clear, natural writing" | [OpenAI models](https://developers.openai.com/api/docs/models) |
| GPT-6 Luna | 3 | 24 | **3** | Code generation, agentic | "for cost-sensitive, high-volume workloads" | [OpenAI models](https://developers.openai.com/api/docs/models) |
| Claude Fable 5.2 | 1 | 62 | **1** | — | "For demanding reasoning and long-horizon agentic work" | [Anthropic models overview](https://platform.claude.com/docs/en/models/overview) |
| Claude Opus 5.5 | 1 code + agentic, else 2 | 55 | **1 code + agentic, else 2** | — | "For long-running agentic coding and knowledge work" | [Anthropic models overview](https://platform.claude.com/docs/en/models/overview) |
| Claude Sonnet 5.5 | 2 | 52 | **2** | — | "The best combination of speed and intelligence" | [Anthropic models overview](https://platform.claude.com/docs/en/models/overview) |
| Claude Haiku 5.5 | 3 | 34 | **3** | Code generation, agentic | "high-volume, latency-sensitive tasks such as classification, extraction, and routing" | [Anthropic models overview](https://platform.claude.com/docs/en/models/overview) |
| Gemini Carbon (gemini-4-carbon) | 1 | 55 | **1** | — | "Our strongest reasoning model for complex software engineering" | [Gemini models](https://aistudio.google.com/docs/models) |
| Gemini Neon (gemini-4-neon) | 1 code, else 2 | 59 | **1 code, else 2** | — | "Frontier-level intelligence with fast task completion across complex software engineering" | [Gemini models](https://aistudio.google.com/docs/models) |
| Gemini 3.8 Flash | 3 | — | **3** | — | "our most intelligent Flash model, engineered for long-horizon software engineering, autonomous agents" | [Gemini 3.8 Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash) |
| Gemini 3.5 Flash-Lite | 3 | — | **3** | Code generation | "designed for high-volume agentic workflows, simple data extraction" | [Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) |
| Mistral Large 4 | 2 (capped) | 24 | **3** ↓ | — | "Our most capable model for agentic coding and cybersecurity" | [Mistral models](https://docs.mistral.ai/models) |
| Mistral 5 Flash | 2 | 37 | **3** ↓ | — | "balancing frontier intelligence, speed, and cost for agentic and coding workloads" | [Mistral models](https://docs.mistral.ai/models) |
| Mistral 5 Nano | 3 | 33 | **3** | Code generation | "high-volume, latency- and cost-sensitive reasoning and agentic tasks" | [Mistral models](https://docs.mistral.ai/models) |
| DeepSeek V4 Pro | 2 (capped) | — | **3** ↓ | — | GA release "greatly enhances agent capabilities" (no positioning line on the docs) | [DeepSeek change log](https://api-docs.deepseek.com/updates/) |
| DeepSeek Flash (V4.1-Flash-1214) | 3 | 38 | **3** | Code generation | "comprehensive enhancement of agent capabilities, focusing on long-horizon complex tasks" | [DeepSeek models & pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| Kimi K3.1 Pro (Together) | 2 (capped) | 43 | **2** | — | Moonshot's "most capable 3T-class open-weight model to date" | [Together: Kimi K3.1 Pro](https://www.together.ai/models/kimi-k3-1-pro) |
| GLM-5.3 (Together) | 2 (capped) | — | **3** ↓ | — | "Z.ai's frontier coding model" | [Together: GLM-5.3](https://www.together.ai/models/glm-5-3) |
| GLM-5.3-Flash (Together) | 3 | 26 | **3** | — | "frontier coding and agentic capability at a fraction of typical inference cost" | [Together: GLM-5.3-Flash](https://www.together.ai/models/glm-5-3-flash) |

↓ = moved down by the leaderboard. Scores from [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), checked 2026-12-21; the models with no score are listed there with "--" for the current index.

## By task type (final tiers)

| Task type | Tier 1 | Tier 2 | Tier 3 |
|---|---|---|---|
| Chat | Astra, Fable, Carbon | Sol, Opus, Sonnet, Neon, Kimi K3.1 Pro | Terra, Luna, Haiku, Gemini 3.8 Flash, Flash-Lite, Mistral Large 4, Mistral 5 Flash, Mistral 5 Nano, DeepSeek V4 Pro, DeepSeek Flash, GLM-5.3, GLM-5.3-Flash |
| Classification / extraction | same as Chat | same as Chat | same as Chat |
| Summarisation | same as Chat | same as Chat | same as Chat |
| RAG / Q&A | same as Chat | same as Chat | same as Chat |
| Code generation | Astra, Fable, **Opus**, Carbon, **Neon** | Sol, Sonnet, Kimi K3.1 Pro | Gemini 3.8 Flash, Mistral Large 4, Mistral 5 Flash, DeepSeek V4 Pro, GLM-5.3, GLM-5.3-Flash |
| Agentic / multi-step | Astra, Fable, **Opus**, Carbon | Sol, Sonnet, Neon, Kimi K3.1 Pro | Terra, Gemini 3.8 Flash, Flash-Lite, Mistral Large 4, Mistral 5 Flash, Mistral 5 Nano, DeepSeek V4 Pro, DeepSeek Flash, GLM-5.3, GLM-5.3-Flash |

## Where I used judgment

- **"Lower of the two" instead of an average.** A wrong "frontier" or "good enough" swap costs a user quality, while a missed swap only costs them a saving. So both sources have to agree before a model counts as good enough.
- **The 10- and 20-point bands.** They are round numbers measured from the best score. Kimi K3.1 Pro (43) is just inside tier 2 (≥ 42). If Artificial Analysis updates, re-copy the scores and the bands follow.
- **One general index for all six task types.** The Intelligence Index is an average across many evaluations, not a per-task score. The provider's named uses still decide which task types a model is listed for, and the leaderboard only lowers the tier.
- **No score means tier 3.** DeepSeek V4 Pro and GLM-5.3 are listed on Artificial Analysis without a current score, so they can only be suggested for "cheapest that works". That's conservative: they may be better than this.
- **The provider-step cap on Mistral, DeepSeek and Together** stays, so a high score alone can never make them tier 1 without an official comparison. Today none of them scores high enough anyway.
- **Disagreements kept as-is.** Artificial Analysis scores Gemini Neon (59) above Gemini Carbon (55), while Google calls Carbon its strongest. Under "lower of the two" Carbon stays tier 1, and Neon stays at its provider tier.
- **GPT-6.1 Terra is tier 3.** OpenAI's "Choosing a model" line names only Astra, Sol and Luna. Terra is described as "fast, efficient" and priced between Sol and Luna. Its score (47) would allow tier 2, but the provider tier wins.
- **Gemini 3.8 Flash is tier 3, but listed for code and agentic work.** Google names software engineering and agents for it.
- **"Knowledge work"** (Opus, Carbon, Neon) is not mapped to RAG or summarisation, because it's too broad to map to one task type.
- The results page shows each alternative's tier, so users can see the trade-off and judge.
