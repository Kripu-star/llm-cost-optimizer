# Customer conversations

<!-- Three REAL conversations, 10–15 min each, 150–300 words each, with people who pay for LLM APIs. -->

## Conversation 1

- **Name / initials:** Mr Bera
- **Role:** Co-founder
- **Company stage:** Early-stage startup
- **Date / format / length:** 2026-12-18, WhatsApp chat, about 15 min
- **Approx. monthly LLM spend:** About $20/month
- **What they use LLMs for:** Content generation, colour theming with contrast decisions, and flow decisions based on user input. They mix OpenAI, Claude and DeepSeek.
- **Quotes (3+):**
  - "Critical tasks which can break the flow for that cant rely on cheaper models, use combination of openai claude and deepseek balancing out cost reliability and performance"
  - "Prompt caching is turned on for all models, we have internal batching mechanisms"
  - "we will test all scenarios where it performs as required and measure the cost then make a decision"
  - "if it gives desired result after 3-4 retries then it is of no use."
  - On a bill spike: "possibly keys leaked through ai chats and agents, fixed with api key rotations every 30 days"
- **Most surprising thing:** Retries. A cheaper model that needs 3–4 tries isn't cheaper, and it hurts the user experience. My tool doesn't model retries. He would test every scenario and measure the cost himself before switching.
- **What it changed in the product:**
  - The "already caching / already batching" checkboxes matter. He already does both, so without them the tool would claim savings he already has.
  - The results page will present a switch as "worth testing", show its assumptions and let you edit them, rather than promise a number.
  - The README will list "doesn't model retries or quality loss" as a known limitation.
  - For the Meterline call, his objection was user experience, not price ("no if it hampers user experience"). So that pitch should lead with "same models, same quality".

## Conversation 2

- **Name / initials:** Mr Halder
- **Role:** Independent AI developer and solo founder
- **Company stage:** Solo, building and testing several products
- **Date / format / length:** 2026-12-19, social media chat, about 30 min
- **Approx. monthly LLM spend:** $20–$100/month, higher when a product gets users or during big experiments
- **What they use LLMs for:** Chatbots, content generation and summaries, extraction from documents, code help, classification, embeddings and RAG.
- **Key points (my paraphrase of what they said, not exact quotes):**
  - If I need three retries with a cheaper model to achieve the same result, the savings disappear.
  - The biggest surprise usually comes from development and testing rather than actual customers.
  - A tool that tells me I'll save $50 but makes my application less reliable isn't helping me.
  - I'm a solo developer, so I don't want to spend hours on sales calls. Show me the technical and financial value first.
- **Most surprising thing:** Their bill surprises came from their own mistakes (retry loops, sending whole chat histories, agents making several calls per action), not from customers. A workload calculator can't see that. Spend alerts would catch it.
- **What it changed / confirmed in the product:**
  - This is the second person to raise retries, which confirms the "worth testing, not a promise" wording and the known limitation in the README.
  - They want different models for different tasks. That's what the routing lever and per-workload recommendations do.
  - At this spend they'd get the honest "small savings" result. The call box stays unticked by default, because they don't want sales calls.

## Conversation 3

- **Name / initials:** Mr Ghosh
- **Role:** CTO and AI engineering lead
- **Company stage:** Startup with customer-facing AI products
- **Date / format / length:** 2026-12-19, social media chat, about 30 min
- **Approx. monthly LLM spend:** $1,000–$5,000/month, across several providers
- **What they use LLMs for:** Customer support, document extraction, RAG search, agents and workflow automation, internal code assistance, classification.
- **Key points (my paraphrase of what they said, not exact quotes):**
  - Our goal isn't to minimize the cost per token. It's to minimize the cost per successful customer outcome.
  - An agent workflow that was designed to make three model calls might start making ten because of retries and tool loops.
  - I'd also want to understand whether the savings are based on actual usage or simply the difference between two providers' advertised token prices.
  - I'd consider a call if there was a credible opportunity to reduce our infrastructure expenditure by 10–20% without introducing operational risks.
- **Most surprising thing:** $100/month of savings wouldn't move them at their spend. What matters to them is a 10–20% cut with no operational risk. That's close to Meterline's assumed 20%, and suggests the call pitch should be a percentage plus reliability terms (SLAs, no lock-in), not a dollar figure.
- **What it changed / confirmed in the product:**
  - They already use caching and batch, and judge them by real cache-hit rates. That confirms the "already caching / batching" checkboxes and the editable cache hit rate.
  - They prefer routing over swapping the whole system, which is the routing lever.
  - Their question "actual usage or advertised prices?" is a fair criticism: this tool uses the user's own volumes but list prices, and doesn't measure quality. The README states that.
