create table if not exists public.digital_twin_daily_usage (
  usage_day date primary key,
  requests integer not null check (requests > 0)
);

alter table public.digital_twin_daily_usage enable row level security;
revoke all on public.digital_twin_daily_usage from public, anon, authenticated;

create or replace function public.claim_digital_twin_request()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.digital_twin_daily_usage (usage_day, requests)
  values ((now() at time zone 'Asia/Shanghai')::date, 1)
  on conflict (usage_day) do update
    set requests = digital_twin_daily_usage.requests + 1
    where digital_twin_daily_usage.requests < 200;

  return found;
end;
$$;

revoke all on function public.claim_digital_twin_request() from public, anon, authenticated;
grant execute on function public.claim_digital_twin_request() to service_role;
