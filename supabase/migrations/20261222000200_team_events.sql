-- 팀 대시보드 2(Hans 12-22): 실제로 볼 숫자 — 퍼널 · 유입 · 공유 · 올린 앱 · 방 크기 · 오류 · 시간대 · 지난 기간 대비.
-- 이벤트는 정해진 이름과 짧은 낱말(prop)만. 대화 · 이름 · 방 정보 없음.
begin;

create table if not exists public.ibang_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default statement_timestamp(),
  day date not null default (statement_timestamp() at time zone 'Asia/Seoul')::date,
  device uuid,
  ev text not null check (ev in ('visit','upload_start','upload_error','analysis_done','stats_finished','certs_open','card_image','card_link','pack_link','shared_open')),
  prop text check (prop ~ '^[a-z0-9_-]{1,16}$'),
  prop2 text check (prop2 ~ '^[a-z0-9_-]{1,16}$')
);
create index if not exists ibang_events_day on public.ibang_events(day, ev);
create index if not exists ibang_events_device on public.ibang_events(device);
create table if not exists public.ibang_event_quota (
  singleton boolean primary key check (singleton),
  minute_start timestamptz not null,
  calls integer not null check (calls between 1 and 6000)
);
alter table public.ibang_events enable row level security;
alter table public.ibang_event_quota enable row level security;
revoke all on public.ibang_events,public.ibang_event_quota from public,anon,authenticated;
grant select on public.ibang_events to service_role;

create or replace function public.ibang_count_event(p_device uuid, p_ev text, p_prop text, p_prop2 text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  m timestamptz := date_trunc('minute',statement_timestamp());
begin
  insert into public.ibang_event_quota as q(singleton,minute_start,calls) values(true,m,1)
  on conflict(singleton) do update set minute_start=excluded.minute_start,
    calls=case when q.minute_start=m then q.calls+1 else 1 end
    where q.minute_start<=m and (q.minute_start<>m or q.calls<6000);
  if not found then raise exception 'event rate limit' using errcode='P0031'; end if;
  insert into public.ibang_events(device,ev,prop,prop2) values(p_device,p_ev,p_prop,p_prop2);
  return true;
end;
$$;
revoke all on function public.ibang_count_event(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.ibang_count_event(uuid,text,text,text) to service_role;

create or replace function public.ibang_team_dashboard(p_from date, p_to date)
returns jsonb language sql stable security definer set search_path='' as $$
with s as (
  select device, coalesce((created_at at time zone 'Asia/Seoul')::date, day) as d, coalesce(created_at, day::timestamptz) as at, created_at
  from public.ibang_analysis_starts
),
first_seen as (select device, min(d) as first_d, min(at) as first_at, max(at) as last_at, count(*) as total, count(distinct d) as days from s where device is not null group by device),
r as (select * from s where d between p_from and p_to),
pr as (select * from s where d between p_from - (p_to - p_from + 1) and p_from - 1),
per as (select device, count(*) as n from r where device is not null group by device),
a as (select * from public.ibang_ad_views where day between p_from and p_to),
e as (select * from public.ibang_events where day between p_from and p_to),
pe as (select * from public.ibang_events where day between p_from - (p_to - p_from + 1) and p_from - 1),
sh as (select * from e where ev in ('card_image','card_link','pack_link')),
opened as (select device, min(created_at) as at from public.ibang_events where ev = 'shared_open' and device is not null group by device),
via as (select f.device from first_seen f join opened o using(device) where o.at <= f.first_at and f.first_d between p_from and p_to),
vis as (select device, min(prop) as src from e where ev = 'visit' and device is not null group by device),
days as (select generate_series(p_from, p_to, interval '1 day')::date as d)
select jsonb_build_object(
  'from', p_from, 'to', p_to,
  'totals', jsonb_build_object(
    'usersAllTime', (select count(*) from first_seen),
    'users', (select count(*) from per),
    'newUsers', (select count(*) from first_seen where first_d between p_from and p_to),
    'returningUsers', (select count(*) from per join first_seen f using(device) where f.first_d < p_from or per.n >= 2),
    'multiDayUsers', (select count(*) from per join first_seen f using(device) where f.days >= 2),
    'uploads', (select count(*) from r),
    'uploadsNoDevice', (select count(*) from r where device is null),
    'uploadsPerUser', (select round(avg(n)::numeric, 2) from per),
    'adViews', (select count(*) from a),
    'adFilled', (select count(*) from a where status = 'filled'),
    'visitors', (select count(*) from vis),
    'shares', (select count(*) from sh),
    'sharers', (select count(distinct device) from sh),
    'sharedOpens', (select count(*) from e where ev = 'shared_open'),
    'viaShare', (select count(*) from via),
    'errors', (select count(*) from e where ev = 'upload_error')
  ),
  'prev', jsonb_build_object(
    'users', (select count(distinct device) from pr),
    'uploads', (select count(*) from pr),
    'adViews', (select count(*) from public.ibang_ad_views where day between p_from - (p_to - p_from + 1) and p_from - 1),
    'visitors', (select count(distinct device) from pe where ev = 'visit'),
    'shares', (select count(*) from pe where ev in ('card_image','card_link','pack_link'))
  ),
  'daily', (select coalesce(jsonb_agg(jsonb_build_object(
      'd', days.d,
      'uploads', (select count(*) from r where r.d = days.d),
      'users', (select count(distinct device) from r where r.d = days.d),
      'newUsers', (select count(*) from first_seen where first_d = days.d),
      'visitors', (select count(distinct device) from e where e.day = days.d and ev = 'visit'),
      'shares', (select count(*) from sh where sh.day = days.d),
      'adViews', (select count(*) from a where a.day = days.d),
      'adFilled', (select count(*) from a where a.day = days.d and status = 'filled')
    ) order by days.d), '[]'::jsonb) from days),
  'funnel', (select jsonb_agg(jsonb_build_object('step', k, 'users', n) order by o) from (values
      ('visit', 1, (select count(distinct device) from e where ev = 'visit')),
      ('upload_start', 2, (select count(distinct device) from e where ev = 'upload_start')),
      ('analysis_done', 3, (select count(distinct device) from e where ev = 'analysis_done')),
      ('stats_finished', 4, (select count(distinct device) from e where ev = 'stats_finished')),
      ('certs_open', 5, (select count(distinct device) from e where ev = 'certs_open')),
      ('share', 6, (select count(distinct device) from sh))) as t(k, o, n)),
  'sources', (select coalesce(jsonb_agg(jsonb_build_object('k', src, 'visitors', v, 'analysed', u) order by v desc), '[]'::jsonb) from (
      select coalesce(vis.src, 'other') as src, count(*) as v,
             count(*) filter (where exists (select 1 from e x where x.device = vis.device and x.ev = 'analysis_done')) as u
      from vis group by 1) x),
  'apps', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]'::jsonb) from (select coalesce(prop, 'auto') as k, count(*) as n from e where ev = 'upload_start' group by 1) x),
  'sizes', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]'::jsonb) from (select coalesce(prop, 'unknown') as k, count(*) as n from e where ev = 'analysis_done' group by 1) x),
  'screens', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]'::jsonb) from (select coalesce(prop2, 'unknown') as k, count(distinct device) as n from e where ev = 'visit' group by 1) x),
  'shareKinds', (select coalesce(jsonb_agg(jsonb_build_object('k', ev, 'n', n) order by n desc), '[]'::jsonb) from (select ev, count(*) as n from sh group by 1) x),
  'errorKinds', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]'::jsonb) from (select coalesce(prop, 'auto') as k, count(*) as n from e where ev = 'upload_error' group by 1) x),
  'hours', (select jsonb_agg(coalesce(n, 0) order by h) from generate_series(0, 23) h left join (
      select extract(hour from created_at at time zone 'Asia/Seoul')::int as hh, count(*) as n from r where created_at is not null group by 1) x on x.hh = h),
  'uses', (select coalesce(jsonb_agg(jsonb_build_object('bucket', b, 'users', c) order by o), '[]'::jsonb) from (
      select case when n = 1 then '1' when n = 2 then '2' when n = 3 then '3' when n <= 5 then '4–5' when n <= 10 then '6–10' else '11+' end as b,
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
