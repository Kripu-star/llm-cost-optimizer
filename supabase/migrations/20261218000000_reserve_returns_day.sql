-- reserve_llm_spend now returns the UTC day it charged (or NULL if refused),
-- so settle_llm_spend updates the SAME row even if midnight UTC passes
-- while the LLM call is in flight.

drop function public.reserve_llm_spend(numeric, numeric);

create function public.reserve_llm_spend(p_estimate numeric, p_cap numeric)
returns date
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

  -- The UPDATE locks the row and Postgres re-checks the WHERE after the lock,
  -- so concurrent calls cannot both squeeze under the cap.
  if found then
    return v_day;
  end if;
  return null;
end;
$$;

revoke execute on function public.reserve_llm_spend(numeric, numeric) from public, anon, authenticated;
