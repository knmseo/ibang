-- Backend foundation. No public table or function access.
begin;
create table if not exists public.ibang_ai_daily (
  day date primary key,
  calls integer not null check (calls >= 0)
);
create table if not exists public.ibang_ai_user_daily (
  day date not null,
  user_id uuid not null,
  calls integer not null check (calls >= 0),
  primary key(day,user_id)
);
create table if not exists public.ibang_issuance (
  serial bigint generated always as identity primary key,
  room_key text not null check (room_key ~ '^[0-9a-f]{64}$'),
  subject_key text not null check (subject_key ~ '^[0-9a-f]{64}$'),
  rule_id text not null check (rule_id ~ '^(R[0-9]{3}|OBS|DEF)$'),
  issuer_key text not null check (issuer_key ~ '^[0-9a-f]{64}$'),
  issued_at timestamptz not null default now(),
  unique(room_key,subject_key,rule_id,issuer_key)
);
alter table public.ibang_ai_daily enable row level security;
alter table public.ibang_ai_user_daily enable row level security;
alter table public.ibang_issuance enable row level security;
revoke all on public.ibang_ai_daily,public.ibang_ai_user_daily,public.ibang_issuance from public,anon,authenticated;
grant select,insert,update on public.ibang_ai_daily,public.ibang_ai_user_daily to service_role;
grant select,insert on public.ibang_issuance to service_role;
grant usage,select on sequence public.ibang_issuance_serial_seq to service_role;

-- Both quotas are reserved in a single transaction BEFORE any external API call.
-- Global row lock serializes reservations across all users.
create or replace function public.ibang_reserve_ai(p_user uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  d date := (now() at time zone 'UTC')::date;
  g integer;
  u integer;
begin
  if p_user is null then return false; end if;
  insert into public.ibang_ai_daily(day,calls) values(d,0)
    on conflict(day) do nothing;
  select calls into g from public.ibang_ai_daily where day=d for update;
  if g>=20 then return false; end if;
  insert into public.ibang_ai_user_daily(day,user_id,calls) values(d,p_user,0)
    on conflict(day,user_id) do nothing;
  select calls into u from public.ibang_ai_user_daily where day=d and user_id=p_user for update;
  if u>=2 then return false; end if;
  update public.ibang_ai_daily set calls=calls+1 where day=d;
  update public.ibang_ai_user_daily set calls=calls+1 where day=d and user_id=p_user;
  return true;
end;
$$;
revoke all on function public.ibang_reserve_ai(uuid) from public,anon,authenticated;
grant execute on function public.ibang_reserve_ai(uuid) to service_role;
commit;
