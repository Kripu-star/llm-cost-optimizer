# Landing copy

## Hero headline (≤10 words)

**Is your LLM bill bigger than it needs to be?**

## Subheadline (≤25 words)

Describe your workload in plain English. In a minute, see what it costs today and which models, caching and batch pricing would cut it.

## Primary CTA

**Check my LLM bill, free** (no sign-up)

Secondary, on shared reports: **Check your own LLM bill, free**

## Social proof (MOCKED — placeholder for launch, not real quotes)

> _"We'd been sending every ticket-tagging job to our flagship model. The batch line alone paid for the afternoon."_ — Mocked quote, founding engineer, seed-stage startup
>
> _"The first cost tool that told me my setup was already fine instead of inventing savings."_ — Mocked quote, CTO, Series A SaaS
>
> **Mocked stat:** "1,200 workloads analysed this month"

All of the above is **mocked** for layout purposes and will be replaced with real quotes (with permission) and real counts after launch.

## FAQ

### Is my data stored?

Not unless you choose to save it. While you work, your workload is stored only in your own browser, so it survives a reload. If you use the plain-English box, that text is sent to Google's Gemini API to fill in the form; on the free tier Google may use it to improve its products, so don't paste secrets or customer data. We don't keep the text.

A report is saved only when you click **Get a shareable link** or ask for it by email. We save the models, volumes, assumptions and results, not your description. If you give your email, it's kept in a separate table and never appears on the public link. We store a one-way hash of your IP address, never the IP itself, only to apply rate limits.

### How accurate is this?

The math is exact for the numbers you enter. Every price comes from the provider's official pricing page, and the date we checked it is shown on the report. The savings depend on two assumptions you can see and change: what share of requests is easy enough for a small model (default 30%), and how often your prompt cache hits (default 70%).

What it can't know: whether a cheaper model needs retries, or how much quality you'd lose on your hardest requests. Treat a model switch as worth testing on your own prompts, not as a promise.

### How do you decide a cheaper model is "good enough"?

Two independent sources have to agree: how the provider positions the model, and its score on the Artificial Analysis Intelligence Index. If either says it's a step down, we treat it as one. Every placement and its source is published in our repo.

### What's the catch? Why is it free?

It's built for Meterline, which sells discounted committed capacity for LLM APIs. If your savings are over $1,000 a month, we'll offer an optional call. The box starts unticked, and nobody contacts you unless you ask. Everyone else just gets the report.

### Do I need exact token counts?

No. Describe your workload in your own words and we'll fill in the form. Anything we guessed is marked "AI guess", so you can check it before calculating. Your provider's usage dashboard has the exact numbers if you want them.
