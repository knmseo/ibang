-- Test receipts and identities use a separate service-only table and sequence.
begin;
create table if not exists public.ibang_test_issuance (
  like public.ibang_issuance including defaults including constraints including identity including indexes
);
alter table public.ibang_test_issuance enable row level security;
revoke all on public.ibang_test_issuance from public,anon,authenticated;
grant select,insert on public.ibang_test_issuance to service_role;
grant usage,select on sequence public.ibang_test_issuance_serial_seq to service_role;

create or replace function public.ibang_record_test_issuance(p_items jsonb)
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
  insert into public.ibang_test_issuance(room_key,subject_key,rule_id,issuer_key)
    select distinct r.room_key,r.subject_key,r.rule_id,r.issuer_key
    from jsonb_to_recordset(p_items) as r(room_key text,subject_key text,rule_id text,issuer_key text)
    order by r.room_key,r.subject_key,r.rule_id,r.issuer_key
    on conflict (room_key,subject_key,rule_id,issuer_key) do nothing;
  -- A new statement sees the winning row if a concurrent INSERT consumed the key.
  return query
    select i.room_key,i.subject_key,i.rule_id,i.issuer_key,'T-'||i.serial::text,i.issued_at
    from jsonb_array_elements(p_items) with ordinality as r(item,position)
    join public.ibang_test_issuance i on (i.room_key,i.subject_key,i.rule_id,i.issuer_key)=
      (r.item->>'room_key',r.item->>'subject_key',r.item->>'rule_id',r.item->>'issuer_key')
    order by r.position;
end;
$$;

revoke all on function public.ibang_record_test_issuance(jsonb) from public,anon,authenticated;
grant execute on function public.ibang_record_test_issuance(jsonb) to service_role;
commit;
