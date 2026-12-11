-- Additive, service-only storage for browser-encrypted certificate fragments.
begin;
create table if not exists public.ibang_links (
  code text primary key check (code ~ '^[A-Za-z0-9_-]{22}$'),
  payload text not null check (octet_length(payload) <= 2048 and payload ~ '^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.ibang_link_write_quota (
  singleton boolean primary key default true check (singleton),
  minute_start timestamptz not null,
  minute_count integer not null check (minute_count >= 0),
  day_start date not null,
  day_count integer not null check (day_count >= 0)
);
alter table public.ibang_links enable row level security;
alter table public.ibang_link_write_quota enable row level security;
revoke all on public.ibang_links,public.ibang_link_write_quota from public,anon,authenticated,service_role;
grant select on public.ibang_links to service_role;

create or replace function public.ibang_put_cert_link(p_code text,p_payload text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  m timestamptz := date_trunc('minute',statement_timestamp());
  d date := (statement_timestamp() at time zone 'UTC')::date;
begin
  insert into public.ibang_link_write_quota as quota (singleton,minute_start,minute_count,day_start,day_count)
  values (true,m,1,d,1)
  on conflict (singleton) do update
    set minute_start=excluded.minute_start,
        minute_count=case when quota.minute_start=m then quota.minute_count+1 else 1 end,
        day_start=excluded.day_start,
        day_count=case when quota.day_start=d then quota.day_count+1 else 1 end
    where quota.minute_start<=m and quota.day_start<=d
      and (quota.minute_start<>m or quota.minute_count<30)
      and (quota.day_start<>d or quota.day_count<1000);
  if not found then return false; end if;
  insert into public.ibang_links(code,payload) values(p_code,p_payload);
  return true;
end;
$$;
revoke all on function public.ibang_put_cert_link(text,text) from public,anon,authenticated;
grant execute on function public.ibang_put_cert_link(text,text) to service_role;
commit;
