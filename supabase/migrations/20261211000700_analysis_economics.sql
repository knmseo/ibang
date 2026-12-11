-- Receive anonymous start receipts. No chat, participant, or issuance IDs are stored.
begin;
create table if not exists public.ibang_analysis_starts (
  id uuid primary key,
  day date not null default (statement_timestamp() at time zone 'UTC')::date
);
create table if not exists public.ibang_analysis_start_quota (
  singleton boolean primary key check (singleton),
  minute_start timestamptz not null,
  calls integer not null check (calls between 1 and 300)
);
create index if not exists ibang_analysis_starts_day on public.ibang_analysis_starts(day);

alter table public.ibang_analysis_starts enable row level security;
alter table public.ibang_analysis_start_quota enable row level security;
revoke all on public.ibang_analysis_starts,public.ibang_analysis_start_quota from public,anon,authenticated;
grant select on public.ibang_analysis_starts to service_role;

create or replace function public.ibang_count_analysis_start(p_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  m timestamptz := date_trunc('minute',statement_timestamp());
begin
  insert into public.ibang_analysis_starts(id) values(p_id) on conflict do nothing;
  if not found then return true; end if;
  insert into public.ibang_analysis_start_quota as q(singleton,minute_start,calls) values(true,m,1)
  on conflict(singleton) do update set minute_start=excluded.minute_start,
    calls=case when q.minute_start=m then q.calls+1 else 1 end
    where q.minute_start<=m and (q.minute_start<>m or q.calls<300);
  if not found then raise exception 'analysis start rate limit' using errcode='P0031'; end if;
  return true;
end;
$$;

revoke all on function public.ibang_count_analysis_start(uuid) from public,anon,authenticated;
grant execute on function public.ibang_count_analysis_start(uuid) to service_role;
commit;
