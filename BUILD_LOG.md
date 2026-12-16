# Build log

<!-- One entry per day, all 6 days. Exact format from the brief:

## Day N — YYYY-MM-DD
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

Day off: still write the entry, Hours worked: 0 and a one-line reason. -->

## Before Day 1 — 2026-12-15
**Hours worked:** 1

**What I did:** Read the brief and the role description. No code.

## Day 1 — 2026-12-16
**Hours worked:** 4

**Shipped today:** Planned the stack (Next.js + TypeScript, Supabase, Resend, Vercel), data model and a day-by-day schedule. Scaffolded the app with ESLint, Vitest and a GitHub Actions CI workflow (lint, type-check, tests). Added the engine types and an empty price catalog with 4 integrity tests that block any price without a dated official source. Wrote the Supabase migration: 4 tables with RLS on and no policies, plus atomic SQL functions for the $5/day LLM spend cap and per-IP rate limiting. Created the Supabase project and checked with curl that the publishable key returns [] for both reports and leads even when a row exists. Added outlines for all required Markdown files. For customer research, built a Google Form (how people pay, spend band, providers, task types, whether they use caching/batch/routing, what would make them trust a savings recommendation, and an optional contact handle for a follow-up chat) and drafted outreach messages for WhatsApp groups and r/LLMDevs.

**Learned:** Prompt caching: the repeated start of a prompt (system prompt, shared context) can be billed at a much lower cache-read price, but only if the prefix matches exactly. I pay for Claude Code and had never heard of it, which makes me think the results page has to explain each lever in plain words, not just show a number. The spend-cap function is safe under concurrent calls not just because UPDATE locks the row, but because Postgres re-checks the WHERE condition after getting the lock, so the check and the write are one step. Supabase's Table editor runs as an admin role and bypasses RLS, so it can't be used to test RLS. Talking to Supabase over its HTTP Data API avoids running out of Postgres connections from serverless functions.

**Stuck on:** CI would have failed because Next.js generates route types into the gitignored .next folder; fixed by running `next typegen` before `tsc`.

**Tomorrow:** Cost engine (baseline, model change, caching, batch, Meterline discount) with at least 5 tests, including the no-double-counting test. Workload form that survives a page reload. Start checking prices for PRICING_SOURCES.md. Share the form, ask groups for intros to people at startups using LLM APIs, and book the first conversation. Most of my WhatsApp contacts are students spending under $100/month, so I need intros to people with real spend.
