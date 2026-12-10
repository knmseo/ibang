-- Private link test quota: separate from the legacy authenticated pilot.
begin;
create table if not exists public.ibang_private_ai_daily (
  day date primary key,
  calls integer not null check (calls >= 0)
);
alter table public.ibang_private_ai_daily enable row level security;
revoke all on public.ibang_private_ai_daily from public, anon, authenticated;
grant select, insert, update on public.ibang_private_ai_daily to service_role;
create or replace function public.ibang_reserve_private_ai()
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  d date := (now() at time zone 'UTC')::date;
  reserved integer;
begin
  insert into public.ibang_private_ai_daily(day,calls)
    values (d,1)
    on conflict(day) do update set calls=public.ibang_private_ai_daily.calls+1
      where public.ibang_private_ai_daily.calls<120
    returning calls into reserved;
  return reserved is not null;
end;
$$;
revoke all on function public.ibang_reserve_private_ai() from public, anon, authenticated;
grant execute on function public.ibang_reserve_private_ai() to service_role;
commit;
