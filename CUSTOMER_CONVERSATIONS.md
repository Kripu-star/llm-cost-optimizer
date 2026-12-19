# Customer conversations

<!-- Three REAL conversations, 10–15 min each, 150–300 words each, with people who pay for LLM APIs. -->

## Conversation 1

- **Name / initials:** Mr Bera
- **Role:** Co-founder
- **Company stage:** Early-stage startup
- **Date / format / length:** 2026-12-18, WhatsApp chat (back and forth), about 15 min
- **Approx. monthly LLM spend:** About $20/month
- **What they use LLMs for:** Content generation, colour theming with contrast decisions, and flow decisions based on user input. They mix OpenAI, Claude and DeepSeek.
- **Quotes (3+):**
  - "Critical tasks which can break the flow for that cant rely on cheaper models, use combination of openai claude and deepseek balancing out cost reliability and performance"
  - "Prompt caching is turned on for all models, we have internal batching mechanisms"
  - "we will test all scenarios where it performs as required and measure the cost then make a decision"
  - "if it gives desired result after 3-4 retries then it is of no use."
  - On a bill spike: "possibly keys leaked through ai chats and agents, fixed with api key rotations every 30 days"
- **Most surprising thing:** Retries. A cheaper model that needs 3–4 tries isn't cheaper, and it hurts the user experience. My tool compares price per request and doesn't account for retries. He also wouldn't trust any estimate on its own. He would test every scenario and measure the cost himself before switching.
- **What it changed in the product:**
  - The "already caching / already batching" checkboxes matter. He already does both, so without them the tool would claim savings he already has.
  - The results page will present a switch as "worth testing", show its assumptions and let you edit them, rather than promise a number.
  - The README will list "doesn't model retries or quality loss" as a known limitation.
  - At ~$20/month he fits the honest "under $50, you're fine" result.
  - For the Meterline call, his objection was user experience, not price ("no if it hampers user experience"). So that pitch should lead with "same models, same quality".

## Conversation 2

- **Name / initials:**
- **Role:**
- **Company stage:**
- **Approx. monthly LLM spend:**
- **Quotes (3+):**
- **Most surprising thing:**
- **What it changed in the product:**

## Conversation 3

- **Name / initials:**
- **Role:**
- **Company stage:**
- **Approx. monthly LLM spend:**
- **Quotes (3+):**
- **Most surprising thing:**
- **What it changed in the product:**
