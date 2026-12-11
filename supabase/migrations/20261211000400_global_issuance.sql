-- Add service-only issuance and empirical rarity queries to the existing ledger.
begin;
create index if not exists ibang_issuance_rule_room on public.ibang_issuance(rule_id,room_key);

create or replace function public.ibang_record_issuance(p_items jsonb)
returns table(room_key text,subject_key text,rule_id text,issuer_key text,serial text,issued_at timestamptz)
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
begin
  if p_items is null or jsonb_typeof(p_items)<>'array' then
    raise exception 'invalid issuance batch' using errcode='22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 100 or exists (
    select 1 from jsonb_array_elements(p_items) as item(row)
    where jsonb_typeof(item.row->'room_key') is distinct from 'string'
       or jsonb_typeof(item.row->'subject_key') is distinct from 'string'
       or jsonb_typeof(item.row->'issuer_key') is distinct from 'string'
       or jsonb_typeof(item.row->'rule_id') is distinct from 'string'
       or (item.row->>'room_key') !~ '^[0-9a-f]{64}$'
       or (item.row->>'subject_key') !~ '^[0-9a-f]{64}$'
       or (item.row->>'issuer_key') !~ '^[0-9a-f]{64}$'
       or (item.row->>'rule_id') !~ '^(R(00[1-9]|0[1-9][0-9]|1[01][0-9]|12[01])|OBS|DEF)$'
       or item.row->>'rule_id' = 'R076'
  ) then
    raise exception 'invalid issuance record' using errcode='22023';
  end if;
  insert into public.ibang_issuance(room_key,subject_key,rule_id,issuer_key)
    select distinct r.room_key,r.subject_key,r.rule_id,r.issuer_key
    from jsonb_to_recordset(p_items) as r(room_key text,subject_key text,rule_id text,issuer_key text)
    order by r.room_key,r.subject_key,r.rule_id,r.issuer_key
    on conflict (room_key,subject_key,rule_id,issuer_key) do nothing;
  -- A new statement sees the winning row if a concurrent INSERT consumed the key.
  return query
    select i.room_key,i.subject_key,i.rule_id,i.issuer_key,'G-'||i.serial::text,i.issued_at
    from jsonb_array_elements(p_items) with ordinality as r(item,position)
    join public.ibang_issuance i on (i.room_key,i.subject_key,i.rule_id,i.issuer_key)=
      (r.item->>'room_key',r.item->>'subject_key',r.item->>'rule_id',r.item->>'issuer_key')
    order by r.position;
end;
$$;

create or replace function public.ibang_issuance_rarity()
returns table(rule_id text,issued_count bigint,issued_total bigint,room_count bigint,room_total bigint,
  issuance_share numeric,room_share numeric,rarity numeric)
language sql stable security invoker set search_path = '' as $$
  with catalog as (
    select 'R'||lpad(n::text,3,'0') as id from generate_series(1,121) as n where n<>76
  ), counted as (
    select i.rule_id,i.room_key from public.ibang_issuance i join catalog c on c.id=i.rule_id
  ), totals as (
    select count(*) as issued,count(distinct room_key) as rooms from counted
  ), per_rule as (
    select counted.rule_id,count(*) as issued,count(distinct room_key) as rooms from counted group by counted.rule_id
  )
  select c.id,coalesce(p.issued,0),t.issued,coalesce(p.rooms,0),t.rooms,
    coalesce(p.issued,0)::numeric/nullif(t.issued,0),
    coalesce(p.rooms,0)::numeric/nullif(t.rooms,0),
    1-coalesce(p.rooms,0)::numeric/nullif(t.rooms,0)
  from catalog c cross join totals t left join per_rule p on p.rule_id=c.id
  order by c.id;
$$;

revoke all on function public.ibang_record_issuance(jsonb),public.ibang_issuance_rarity() from public,anon,authenticated;
grant execute on function public.ibang_record_issuance(jsonb),public.ibang_issuance_rarity() to service_role;
commit;
