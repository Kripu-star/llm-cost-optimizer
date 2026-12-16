-- Initial schema. Run in the Supabase SQL editor (or `supabase db push`).
--
-- Access model: Row Level Security is ON for every table and there are NO
-- policies, so the public anon key can read or write nothing. Only our server
-- routes touch the database, using the service-role key (which bypasses RLS)
-- from a server-only environment variable.

-- ---------------------------------------------------------------------------
-- reports: one saved cost report. Public by slug (served through our server).
-- Contains NO personal data, so the public page can show it as-is.
-- ---------------------------------------------------------------------------
create table public.reports (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique,              -- short random id used in /r/<slug>
  workload           jsonb not null,                    -- the validated input lines
  result             jsonb not null,                    -- engine output snapshot at save time
  current_monthly    numeric(14, 2) not null,           -- copied out of result for the OG image and queries
  optimized_monthly  numeric(14, 2) not null,
  annual_savings     numeric(14, 2) not null,
  engine_version     text not null,                     -- so an old report can be explained later
  catalog_checked_on date not null,                     -- oldest price date used in this report
  source             text not null check (source in ('manual', 'intake')),
  created_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- leads: personal data. Never read by the public report page.
-- Keeping it in its own table is how email/company stay out of shared URLs.
-- ---------------------------------------------------------------------------
create table public.leads (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references public.reports (id) on delete cascade,
  email         text not null check (position('@' in email) > 1),
  company       text,
  role          text,
  spend_band    text,                                    -- validated in the app
  wants_call    boolean not null default false,
  price_alerts  boolean not null default false,          -- "tell me when prices drop"
  email_sent_at timestamptz,
  created_at    timestamptz not null default now()
);
create index leads_report_id_idx on public.leads (report_id);

-- ---------------------------------------------------------------------------
-- llm_spend_daily: running total of LLM spend per UTC day, for the hard cap.
-- reserved_usd = settled actual costs + worst-case estimates of calls in flight.
-- ---------------------------------------------------------------------------
create table public.llm_spend_daily (
  day          date primary key,
  reserved_usd numeric(10, 6) not null default 0,
  actual_usd   numeric(10, 6) not null default 0,
  calls        integer not null default 0
);

-- ---------------------------------------------------------------------------
-- rate_limits: fixed-window counters. bucket = "<route>:<hashed ip>".
-- We store a hash, never the raw IP.
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  count        integer not null,
  primary key (bucket, window_start)
);

alter table public.reports         enable row level security;
alter table public.leads           enable row level security;
alter table public.llm_spend_daily enable row level security;
alter table public.rate_limits     enable row level security;

-- ---------------------------------------------------------------------------
-- reserve_llm_spend: atomically reserve a worst-case estimate before an LLM
-- call. Returns false (and reserves nothing) if it would push today's total
-- over the cap. The UPDATE locks the row, and Postgres re-checks the WHERE
-- after taking the lock, so two concurrent calls cannot both squeeze under.
-- ---------------------------------------------------------------------------
create function public.reserve_llm_spend(p_estimate numeric, p_cap numeric)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
begin
  insert into llm_spend_daily (day) values (v_day) on conflict (day) do nothing;

  update llm_spend_daily
     set reserved_usd = reserved_usd + p_estimate,
         calls        = calls + 1
   where day = v_day
     and reserved_usd + p_estimate <= p_cap;

  return found;  -- true if the UPDATE matched the row
end;
$$;

-- ---------------------------------------------------------------------------
-- settle_llm_spend: after the call, swap the estimate for the real cost.
-- ---------------------------------------------------------------------------
create function public.settle_llm_spend(p_day date, p_estimate numeric, p_actual numeric)
returns void
language sql
security definer
set search_path = public
as $$
  update llm_spend_daily
     set reserved_usd = reserved_usd - p_estimate + p_actual,
         actual_usd   = actual_usd + p_actual
   where day = p_day;
$$;

-- ---------------------------------------------------------------------------
-- hit_rate_limit: count one request in the current fixed window and return
-- true if the caller is still within p_limit. INSERT ... ON CONFLICT is a
-- single atomic statement, so concurrent requests are counted correctly.
-- ---------------------------------------------------------------------------
create function public.hit_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_count integer;
begin
  insert into rate_limits (bucket, window_start, count)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set count = rate_limits.count + 1
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

-- Supabase grants EXECUTE on new functions to the anon and authenticated
-- roles by default. Take that away so only the service role can call them.
revoke execute on function public.reserve_llm_spend(numeric, numeric)          from public, anon, authenticated;
revoke execute on function public.settle_llm_spend(date, numeric, numeric)     from public, anon, authenticated;
revoke execute on function public.hit_rate_limit(text, integer, integer)       from public, anon, authenticated;
