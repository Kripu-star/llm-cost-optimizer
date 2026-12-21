# Go-to-market

## Target user

**The founding engineer or CTO of a seed-to-Series-A startup whose product calls LLM APIs, spending about $2k–$30k a month on them.** They picked a model at launch, never revisited it, and get asked "why is this bill so high?"

Why not everyone: my first outreach mostly reached students on free tiers, and two of my three interviewees spend $20–100/month. The tool honestly tells them they're fine, but they'll never be Meterline customers. A tech lead in my survey showed the real split: **the company pays, so engineers feel the pain only when someone asks about the bill.** The target owns both the code and the cost. My CTO interviewee ($1,000–5,000/month) fits.

## The moment they need this

One of these just happened:
- **The monthly invoice jumped** after a feature launched or usage grew.
- **An investor or the board asked about gross margin**, and LLM cost is the biggest variable line.
- **A new model launched** at a lower price and they wonder whether to switch.

What they search: "reduce OpenAI API cost", "Claude vs GPT price per request", "is prompt caching worth it", "batch API savings", "cheapest model for classification". They don't know their token counts, but can describe their workload in one sentence, which is what the plain-English box is for.

## Where they spend time online

- **Hacker News**: Show HN, and threads on every model launch and price change.
- **Reddit:** r/LLMDevs (where I already posted the survey), r/OpenAI, r/ClaudeAI, r/LocalLLaMA.
- **Newsletters:** Latent Space, TLDR AI, Ben's Bites.
- **Discord and forums:** provider developer communities (the OpenAI Developer Forum, Anthropic's developer Discord, the Google AI developer forum).
- **X:** founders and engineers who post their API bills or "we cut our LLM cost by X%" threads.

## First 100 users in 30 days, with no paid budget

A user = someone who calculates a report.

- **Week 1: warm and targeted (20–30 users).**
  - Send it to my survey and interview contacts, asking each for one intro to a founder with real API spend.
  - DM 30 founders a week who posted about API costs: "describe your workload in one sentence and I'll show you what it could cost."
- **Week 2: launch (50+ users).**
  - Post a Show HN, and a post on r/LLMDevs led by a finding rather than the tool. For example: *"Routing easy requests plus prompt caching took this support bot from $2,100 to $1,243 a month: here's the calculator I built"*, linking the real shared report.
- **Week 3: ride a price change.** When a provider changes prices or launches a model, post within hours: "here's what this means for a typical support bot", with a pre-filled report link.
- **Week 4: a data post.** "What N workloads taught us about LLM spend" (aggregates only), submitted to the newsletters above.

**The growth loop runs throughout.**
- Every report has its own public link and a preview card showing "Save $X a year".
- Engineers share it with their team to justify a change; each shared page ends with "Check your own LLM bill, free".

## A channel only Meterline could use

**Meterline's routing gateway.**
Meterline sees real request mixes from teams on its gateway. It can put a report, pre-filled from their actual traffic, in gateway onboarding and monthly usage emails: exact, not estimated. A solo builder has no such data, and it reaches exactly the high-spend teams the tool is for.

## Good week-1 numbers

These are targets, not results, using the funnel in UNIT_ECONOMICS.md:

| Metric | Week-1 target | Why |
|---|---|---|
| Reports calculated | 150 | Network, 30 DMs, one post |
| Reports in the over-$1,000/month band | 15 (10%) | Are we reaching high spenders? |
| Shared links created | 15 (10%) | Is the growth loop working? |
| Emails left | 20 | Do people trust the numbers? |
| Calls booked | 1 | 5% of big-band reports, rounded up |

If under 5% land in the big-savings band, I'd shift from community posts to direct outreach before launching on HN.
