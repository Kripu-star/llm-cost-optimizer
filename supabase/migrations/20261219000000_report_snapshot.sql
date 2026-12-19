-- A saved report must explain itself without today's catalog, so it also
-- stores the assumptions it was computed with and the display name of every
-- model it mentions. Run in the Supabase SQL editor after the earlier migrations.
--
-- The temporary defaults only let this run if the table already has rows;
-- they are dropped right away, so new rows must always provide real values.

alter table public.reports
  add column assumptions jsonb not null default '{"routingEasyShare":0.3,"cacheHitRate":0.7}'::jsonb,
  add column model_names jsonb not null default '{}'::jsonb;

alter table public.reports
  alter column assumptions drop default,
  alter column model_names drop default;
