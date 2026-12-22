-- 팀 대시보드(Hans 12-22): 고유 사용자 · 사람(기기)마다 사용 횟수 · 광고 노출 수.
-- '사용자'는 브라우저에 저장한 무작위 기기 번호(ibang-device)로 셉니다. 대화 · 이름 · 방 정보는 받지 않습니다.
-- 날짜는 한국 시간. AdSense와 맞출 때는 ads_day(미국 태평양 시간)를 씁니다.
begin;

-- 1) 분석 시작에 기기 번호와 시각
alter table public.ibang_analysis_starts add column if not exists device uuid;
alter table public.ibang_analysis_starts add column if not exists created_at timestamptz; -- 예전 행은 비워 둠(날짜만 있음)
alter table public.ibang_analysis_starts alter column created_at set default statement_timestamp();
create index if not exists ibang_analysis_starts_device on public.ibang_analysis_starts(device);
create index if not exists ibang_analysis_starts_created on public.ibang_analysis_starts(created_at);

create or replace function public.ibang_count_analysis_start(p_id uuid, p_device uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  m timestamptz := date_trunc('minute',statement_timestamp());
begin
  insert into public.ibang_analysis_starts(id,device) values(p_id,p_device) on conflict do nothing;
  if not found then return true; end if;
  insert into public.ibang_analysis_start_quota as q(singleton,minute_start,calls) values(true,m,1)
  on conflict(singleton) do update set minute_start=excluded.minute_start,
    calls=case when q.minute_start=m then q.calls+1 else 1 end
    where q.minute_start<=m and (q.minute_start<>m or q.calls<300);
  if not found then raise exception 'analysis start rate limit' using errcode='P0031'; end if;
  return true;
end;
$$;
revoke all on function public.ibang_count_analysis_start(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ibang_count_analysis_start(uuid,uuid) to service_role;

-- 2) 광고 노출: 광고 칸이 화면 가까이 와서 광고를 요청한 순간 1번. status = AdSense가 광고를 채웠는지
create table if not exists public.ibang_ad_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default statement_timestamp(),
  day date not null default (statement_timestamp() at time zone 'Asia/Seoul')::date,
  ads_day date not null default (statement_timestamp() at time zone 'America/Los_Angeles')::date,
  device uuid,
  unit text not null check (unit ~ '^[0-9]{1,16}$'),
  placement text not null check (placement in ('card','bottom')),
  status text not null check (status in ('filled','unfilled','unknown'))
);
create index if not exists ibang_ad_views_day on public.ibang_ad_views(day);
create table if not exists public.ibang_ad_view_quota (
  singleton boolean primary key check (singleton),
  minute_start timestamptz not null,
  calls integer not null check (calls between 1 and 3000)
);
alter table public.ibang_ad_views enable row level security;
alter table public.ibang_ad_view_quota enable row level security;
revoke all on public.ibang_ad_views,public.ibang_ad_view_quota from public,anon,authenticated;
grant select on public.ibang_ad_views to service_role;

create or replace function public.ibang_count_ad_view(p_device uuid, p_unit text, p_place text, p_status text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  m timestamptz := date_trunc('minute',statement_timestamp());
begin
  insert into public.ibang_ad_view_quota as q(singleton,minute_start,calls) values(true,m,1)
  on conflict(singleton) do update set minute_start=excluded.minute_start,
    calls=case when q.minute_start=m then q.calls+1 else 1 end
    where q.minute_start<=m and (q.minute_start<>m or q.calls<3000);
  if not found then raise exception 'ad view rate limit' using errcode='P0031'; end if;
  insert into public.ibang_ad_views(device,unit,placement,status) values(p_device,p_unit,p_place,p_status);
  return true;
end;
$$;
revoke all on function public.ibang_count_ad_view(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.ibang_count_ad_view(uuid,text,text,text) to service_role;

-- 3) 팀 비밀번호 시도 제한: 1분에 30번까지(맞든 틀리든)
create table if not exists public.ibang_team_login_quota (
  singleton boolean primary key check (singleton),
  minute_start timestamptz not null,
  calls integer not null check (calls between 1 and 30)
);
alter table public.ibang_team_login_quota enable row level security;
revoke all on public.ibang_team_login_quota from public,anon,authenticated;

create or replace function public.ibang_team_login_attempt()
returns boolean language plpgsql security definer set search_path='' as $$
declare
  m timestamptz := date_trunc('minute',statement_timestamp());
begin
  insert into public.ibang_team_login_quota as q(singleton,minute_start,calls) values(true,m,1)
  on conflict(singleton) do update set minute_start=excluded.minute_start,
    calls=case when q.minute_start=m then q.calls+1 else 1 end
    where q.minute_start<=m and (q.minute_start<>m or q.calls<30);
  return found;
end;
$$;
revoke all on function public.ibang_team_login_attempt() from public,anon,authenticated;
grant execute on function public.ibang_team_login_attempt() to service_role;

-- 4) 대시보드 숫자 한 번에. 기기 번호는 앞 8자리만 내보냄
create or replace function public.ibang_team_dashboard(p_from date, p_to date)
returns jsonb language sql stable security definer set search_path='' as $$
with s as (
  select device, coalesce((created_at at time zone 'Asia/Seoul')::date, day) as d, coalesce(created_at, day::timestamptz) as at
  from public.ibang_analysis_starts
),
first_seen as (select device, min(d) as first_d, min(at) as first_at, max(at) as last_at, count(*) as total from s where device is not null group by device),
r as (select * from s where d between p_from and p_to),
per as (select device, count(*) as n from r where device is not null group by device),
a as (select * from public.ibang_ad_views where day between p_from and p_to),
days as (select generate_series(p_from, p_to, interval '1 day')::date as d)
select jsonb_build_object(
  'from', p_from, 'to', p_to,
  'totals', jsonb_build_object(
    'usersAllTime', (select count(*) from first_seen),
    'users', (select count(*) from per),
    'newUsers', (select count(*) from first_seen where first_d between p_from and p_to),
    'returningUsers', (select count(*) from per join first_seen f using(device) where f.first_d < p_from or per.n >= 2),
    'uploads', (select count(*) from r),
    'uploadsNoDevice', (select count(*) from r where device is null),
    'uploadsPerUser', (select round(avg(n)::numeric, 2) from per),
    'adViews', (select count(*) from a),
    'adFilled', (select count(*) from a where status = 'filled')
  ),
  'daily', (select coalesce(jsonb_agg(jsonb_build_object(
      'd', days.d,
      'uploads', (select count(*) from r where r.d = days.d),
      'users', (select count(distinct device) from r where r.d = days.d),
      'newUsers', (select count(*) from first_seen where first_d = days.d),
      'adViews', (select count(*) from a where a.day = days.d),
      'adFilled', (select count(*) from a where a.day = days.d and status = 'filled')
    ) order by days.d), '[]'::jsonb) from days),
  'uses', (select coalesce(jsonb_agg(jsonb_build_object('bucket', b, 'users', c) order by o), '[]'::jsonb) from (
      select case when n = 1 then '1번' when n = 2 then '2번' when n = 3 then '3번' when n <= 5 then '4–5번' when n <= 10 then '6–10번' else '11번 이상' end as b,
             case when n = 1 then 1 when n = 2 then 2 when n = 3 then 3 when n <= 5 then 4 when n <= 10 then 5 else 6 end as o, count(*) as c
      from per group by 1, 2) x),
  'top', (select coalesce(jsonb_agg(jsonb_build_object('id', left(per.device::text, 8), 'uses', per.n, 'total', f.total,
      'first', f.first_at, 'last', f.last_at) order by per.n desc, f.last_at desc), '[]'::jsonb)
      from (select * from per order by n desc limit 50) per join first_seen f using(device)),
  'ads', (select coalesce(jsonb_agg(jsonb_build_object('unit', unit, 'placement', placement, 'views', v, 'filled', fl) order by v desc), '[]'::jsonb) from (
      select unit, placement, count(*) as v, count(*) filter (where status = 'filled') as fl from a group by 1, 2) x)
);
$$;
revoke all on function public.ibang_team_dashboard(date,date) from public,anon,authenticated;
grant execute on function public.ibang_team_dashboard(date,date) to service_role;
commit;
