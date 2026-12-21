# Unit economics

Every number is an **assumption** unless it comes from the brief (20% discount) or the product (calls offered above $1,000/month of savings).

## What a converted customer is worth

| | Value | Basis |
|---|---|---|
| LLM spend moved to Meterline (list price), **S** | $10,000/month | Assumption: a big-savings team |
| What the customer pays | 0.8 × S = **$8,000/month** | Brief: flat 20% off list |
| Meterline's cost of that capacity | 0.68 × S = $6,800/month | Assumption: bought at 32% off list |
| Gross profit | **$1,200/month** (15% margin on revenue) | 0.8S − 0.68S |
| Customer lifetime | 24 months | Assumption: 12-month commits, renewed once |
| **Customer value (gross profit over lifetime)** | **$28,800** | 1,200 × 24 |

Using the common rule of thumb **LTV/CAC ≥ 3**, Meterline can spend up to **$9,600** to acquire one customer.

## Customer acquisition cost by channel

Shared funnel assumptions for broad channels:
- 10% of reports land in the over-$1,000/month band;
- 5% of those book a call;
- 20% of calls close.

That's **1 customer per 1,000 reports** (0.1%).

Sales cost per customer: 5 calls (1 ÷ 20%) × 1.5 hours (call plus prep) × $60/hour = **$450**. Founder or marketing time is valued at **$20/hour**.

| Channel | Cost | Yield (assumed) | Channel cost per customer | **CAC** (with $450 sales) |
|---|---|---|---|---|
| Launch posts (Show HN, Reddit) | 8 h = $160 per post | 1,500 reports → 1.5 customers | $107 | **≈ $560** |
| Founder DMs (X, LinkedIn) | 5 h = $100 per week for 30 DMs | 10 reports/week; targeted, so 40% big band, 15% book a call → 0.12 customers | $833 | **≈ $1,280** |
| Shared report links (growth loop) | ≈ $0 extra, already built | free reports from shared links | ≈ $0 | **≈ $450** |
| Meterline-only: report link in gateway onboarding and provider price-change emails | ≈ $0 extra per report once built | warm, high-spend audience | ≈ $0 | **≈ $450** |

Every channel is far under the $9,600 ceiling.

## Conversion rates needed

Working back from the ceiling for launch posts:

```
Allowed channel cost per customer = $9,600 − $450 sales = $9,150
Cost per report (launch posts)    = $160 ÷ 1,500     = $0.107
Reports we can afford per customer = 9,150 ÷ 0.107  ≈ 85,600
=> report → paying customer must be ≥ 1 in 85,600 ≈ 0.0012%
```

My assumed rate (0.1%) is about **85× better than break-even**.

**The conclusion matters more than the exact numbers: acquisition cost is not the constraint. The volume of high-spend teams who run a report is.**

## What has to be true for $1M ARR in 18 months

"ARR" could mean revenue or gross profit, so both:

```
A) ARR = Meterline revenue
   per customer: 0.8 × $10,000 × 12 = $96,000/year
   customers:    $1,000,000 ÷ 96,000 ≈ 11
   reports:      11 ÷ 0.1% = 11,000 over 18 months ≈ 610/month
                 (≈ 61 big-band reports a month)

B) ARR = Meterline gross profit
   per customer: $1,200 × 12 = $14,400/year
   customers:    $1,000,000 ÷ 14,400 ≈ 70
   reports:      70 ÷ 0.1% = 70,000 over 18 months ≈ 3,900/month
                 (≈ 390 big-band reports a month)
```

For (A), these must all hold:
1. **About 60 high-spend teams a month** see a big-savings report: plausible from launch posts plus the Meterline-only channel.
2. **5% of them book a call.**
3. **The average customer moves about $10k/month.**

(B) needs about 6× the volume: the growth loop and Meterline's channel must work too.

## The riskiest assumptions

- **High-spend share (10%).** My evidence points lower: two of my three interviewees spend $20–100/month, and most survey responders were students. At 2%, every report number above is 5× larger.
- **Call bookings (5%).** My first interviewee's objection was user experience, not price, and he'd test before trusting any estimate. The pitch must lead with "same models, same quality".
- **Contract size ($10k/month).** At $3k/month, the customers needed roughly triple.

I'd measure these three first (see METRICS.md).
