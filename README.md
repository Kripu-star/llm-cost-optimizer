# LLM Cost Optimizer

A free web app that tells an engineer or founder what their LLM API workload costs today and how much less it could cost: a cheaper model that still meets their quality bar, prompt caching, batch pricing and routing, each with the dollar amount it saves. It's for small teams who picked a model at launch and never revisited it. Results get a shareable public link, and teams with big savings are offered a call with Meterline (a fictional company that sells discounted committed LLM capacity).

**Live:** https://llm-cost-optimizer-jade.vercel.app · **Demo video:** https://youtu.be/S9m0kyHVd9A

Lighthouse mobile (PageSpeed Insights, 2026-12-21): Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100.

## Screenshots

| Describe your workload | Results | Shared report |
|---|---|---|
| ![Workload form with the plain-English box](docs/screenshots/1-form.png) | ![Results: headline numbers, lever chart, per-line comparison](docs/screenshots/2-results.png) | ![Public report page and its link preview](docs/screenshots/3-share.png) |

## How it works

1. Describe your workload in plain English, or fill in the form directly. One line per workload: model, requests per month, tokens per request, task type, quality requirement, repeated-prefix share, and the share that can wait 24 hours.
2. If you used the text box, an LLM (Gemini 3.5 Flash-Lite) fills in the form. Guessed values are marked "AI guess", and nothing is calculated until you review and click **Calculate**.
3. Deterministic code (no LLM) calculates today's cost, the best model change, caching and batch savings, and Meterline's extra 20%.
4. Share the report as a public link, or enter your email to get it by email.

## Quick start

Requirements: Node.js 20+, a free [Supabase](https://supabase.com) project. Optional: a Gemini API key (for the plain-English box) and a [Resend](https://resend.com) account with a verified domain (for emails).

```bash
git clone https://github.com/Kripu-star/llm-cost-optimizer.git
cd llm-cost-optimizer
npm install
cp .env.example .env.local   # fill in the values, see the table below
```

Database: in the Supabase SQL editor, run the files in `supabase/migrations/` in order (by file name).

```bash
npm run dev                  # http://localhost:3000
```

Checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npm run typecheck
npm test
```

### Deploy (Vercel)

1. Import the GitHub repo in Vercel (framework: Next.js, no build settings to change).
2. Add the environment variables below under Settings → Environment Variables (Production).
3. Deploy. Every push to `main` redeploys.

### Environment variables

All are server-only except `NEXT_PUBLIC_SITE_URL`. See [.env.example](.env.example).

| Variable | Required | What it does |
|---|---|---|
| `SUPABASE_URL` | yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server key for the database. Tables have RLS on and no policies, so only the server can read or write |
| `IP_HASH_SECRET` | yes | Random secret used to hash IPs before they are stored (`openssl rand -hex 32`) |
| `LLM_API_KEY` | for AI intake | Gemini API key |
| `LLM_MODEL` | for AI intake | `gemini-3.5-flash-lite` |
| `LLM_INPUT_PRICE_PER_M`, `LLM_OUTPUT_PRICE_PER_M` | for AI intake | The intake model's paid-tier prices per 1M tokens, used by the spend cap |
| `LLM_DAILY_CAP_USD` | for AI intake | Daily LLM budget; clamped to $5 in code |
| `RESEND_API_KEY`, `EMAIL_FROM` | for email | Resend key, and a sender on a domain verified in Resend |
| `NEXT_PUBLIC_SITE_URL` | no | Public base URL for emails and link previews; defaults to the production URL |

If the AI variables are missing, the text box says the assistant is off and the form still works. If the email variables are missing, leads are still saved and the page shows the report link.

## Decisions

1. **The LLM only fills in the form; all math and recommendations are plain code.** Costs must be reproducible and explainable line by line, which an LLM can't guarantee. The intake output is validated with a Zod schema, guessed fields are marked, and the user reviews them before anything is calculated. Any failure (timeout, bad JSON, off-topic text, cap reached) falls back to the manual form with a message. *Trade-off:* users still have to check token counts themselves; the AI only gives a starting point.

2. **Levers are applied in a fixed order, and each is measured on the result of the previous one: model change → caching → batch.** The model change is either a downgrade *or* routing, never both, because both act on the same traffic. Caching is then priced on the model you'd actually be using, so a saving on a model you've been told to drop is never counted. The model change is chosen by its cost *after* caching and batch, so a model with a better cache discount can beat one with a lower list price. Meterline's 20% is shown separately, on top. *Trade-off:* the per-lever split depends on the order (caching first would show a bigger caching number), but the total is the same and nothing is counted twice, which a test proves.

3. **A model is only "good enough" when its provider and an independent leaderboard agree.** Tiers are the lower of how the provider positions the model and its [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) score band, and Mistral, DeepSeek and Together models can't be tier 1 without an official comparison ([MODEL_TIERS.md](MODEL_TIERS.md)). *Trade-off:* a wrong switch costs the user quality, a missed one only costs them a saving, so I chose to miss some real savings rather than recommend a weaker model.

4. **Routing share (30%) and cache hit rate (70%) are visible, editable assumptions, not hidden constants.** Nobody outside the user's team knows how many of their requests are easy or how often their cache would hit. They're shown on the results page and saved with each report. *Trade-off:* one more thing on the screen, but the result is honest about what it depends on.

5. **Cost safety fails closed.** Before each LLM call, the worst-case cost (input bytes as a token upper bound, plus twice the output cap for thinking) is reserved against a $5/day cap in one atomic Postgres statement, and settled to the real cost afterwards. Per-IP rate limits and the cap live in Postgres too. If the database is down, the AI is off rather than uncapped. *Trade-off:* the reservation is pessimistic (about $0.017 a call against a real cost that's usually much lower), so the cap can turn the assistant off before $5 is actually spent.

6. **Reports are saved only on Share or email, as a snapshot.** Nothing is stored while you experiment. A saved report keeps its workload, assumptions, results and price date, so a shared link never changes when prices change later. Email and company live in a separate table that the public page never reads. *Trade-off:* a shared link can show outdated prices, so the page shows the date the prices were checked.

7. **Bot protection without a CAPTCHA.** The email form has a hidden honeypot field (bots that fill it get a fake success and nothing is stored) plus per-IP limits (3/min, 10/day). *Trade-off:* a targeted bot can get past a honeypot, but a CAPTCHA would add friction at the exact moment we ask for an email.

8. **Email is best effort.** If Resend fails or isn't set up, the lead is still saved and the page shows the link, so nobody loses their report. The "talk to Meterline" box starts unticked, so a sales call is a real opt-in.

9. **The form opens with one example workload already filled in.** Someone who skips the AI box can press Calculate straight away, see how the results work, and then change the numbers to their own. If the example is still untouched, **Fill the form for me** replaces it with what the AI found; once you edit it, it's kept, so nothing you typed is ever thrown away. If a workload has no model (for example, the AI found none in your text), the model box reads "Choose a model…" and the form won't calculate until you pick one. *Trade-off:* someone could calculate on the example numbers without noticing they aren't theirs. Empty fields would prevent that, but every field would then have to be filled before anything works, so I kept the example.

## Known limitations

- **Retries and quality loss aren't modelled.** A cheaper model that needs retries may cost more than it looks. The results present a switch as worth *testing*, not a promise. (This came from a customer conversation; see [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md).)
- **One general quality index for all task types.** The leaderboard can only lower a tier, never add a model to a task the provider doesn't name.
- **Prices are standard-tier list prices** checked on 2026-12-19 ([PRICING_SOURCES.md](PRICING_SOURCES.md)). Off-peak, regional and volume discounts aren't included.

## Repository guide

| File | What's in it |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, stack choice, cost and latency bounds, scaling to 10,000 reports/day |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) | Every price and tier placement, with its source |
| [PROMPTS.md](PROMPTS.md) | The intake prompt, output schema, and what didn't work |
| [TESTS.md](TESTS.md) | Every automated test and how to run it |
| [BUILD_LOG.md](BUILD_LOG.md) · [DEVLOG.md](DEVLOG.md) · [RETRO.md](RETRO.md) | Daily log (DEVLOG points to it, with commits per day) and retrospective |
| [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) ([USER_INTERVIEWS.md](USER_INTERVIEWS.md) points to it) · [LANDING_COPY.md](LANDING_COPY.md) · [METRICS.md](METRICS.md) | Go-to-market and business |
