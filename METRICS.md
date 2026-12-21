# Metrics

People use this tool a few times a year: when a bill jumps, a new model launches or someone asks about margins. So daily or weekly active users would say nothing. What matters to Meterline is whether the tool finds teams with real money to save and earns enough trust that they raise their hand.

## North Star metric and why

**Qualified leads per month:** reports showing more than $1,000/month of potential savings where the visitor then left their email.

- **Why "qualified":** only big workloads can become Meterline customers. Hobbyist reports help reputation but don't pay.
- **Why "left their email":** they saw the result and trusted it enough to want it again. That's the clearest sign the output was believable.
- **Why per month:** usage is bursty (launches, Hacker News posts), so weekly numbers swing too much to steer by.

## Three input metrics

1. **Reports calculated from new visitors.** The reach of each channel: how many people got all the way to a result. Split by traffic source.
2. **Share of reports in the over-$1,000/month band.** Whether we're reaching the right audience. If this is low, more traffic won't help; we need different channels.
3. **Email capture rate on high-savings reports.** Whether people trust the numbers. Things that move it: the "worth testing" framing, visible assumptions, honest "already efficient" messages for others.

A fourth number to watch, because it's the growth loop: **shared-link views per report shared**. Each preview card should bring new visitors.

## What I'd instrument first

Privacy-friendly event counts, with no email, description text or IP in analytics:

1. `calculate`: with the savings band (small / medium / large) and whether AI intake was used.
2. `intake_result`: success, or the fallback reason (timeout, invalid output, not a workload, cap reached). This shows whether the AI feature helps or gets in the way.
3. `share_link_created` and `shared_report_viewed`, with the referrer. This measures the growth loop.
4. `lead_submitted`: with the band and whether the call box was ticked.
5. The UTM source on the first page view, carried to the events above, so every metric can be split by channel.

## The number that would make me change direction

**If, after the first 500 reports, fewer than 5% show savings over $1,000/month**, the tool is reaching the wrong people. Teams with big bills aren't finding it, and posting more on the same channels won't fix that. I'd stop broad launches and go direct: AI-startup founders and engineering leads on X, LinkedIn, accelerator Slack groups and Meterline's own gateway users.

The second warning sign: **if high-savings visitors leave their email less than 10% of the time**, the audience is right but they don't trust the numbers. Then the next work is trust (a live spot-check of a real prompt on the cheaper model, real usage import), not traffic.
