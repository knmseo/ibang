-- Keep private AI cost receipts independent of issuance and production reporting.
begin;
create table if not exists public.ibang_budget_ai_runs (
  run_id uuid primary key,
  started_at timestamptz not null default now(),
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  usd_micros integer check (usd_micros >= 0)
);
alter table public.ibang_budget_ai_runs enable row level security;
revoke all on public.ibang_budget_ai_runs from public,anon,authenticated;
grant select,insert,update on public.ibang_budget_ai_runs to service_role;

create or replace function public.ibang_reserve_budget_ai(p_run uuid)
returns text language plpgsql security invoker set search_path='' as $$
begin
  insert into public.ibang_budget_ai_runs(run_id) values(p_run) on conflict do nothing;
  if not found then return 'duplicate'; end if;
  if not public.ibang_reserve_private_ai() then
    -- Release this uncommitted reservation without leaving a run marked used.
    raise exception 'private pilot daily limit' using errcode='P0030';
  end if;
  return 'reserved';
end;
$$;

create or replace function public.ibang_record_budget_ai_usage(p_run uuid,p_input integer,p_output integer,p_usd_micros integer)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_input is null or p_output is null or p_usd_micros is null then return false; end if;
  update public.ibang_budget_ai_runs
    set input_tokens=p_input,output_tokens=p_output,usd_micros=p_usd_micros
    where run_id=p_run and input_tokens is null;
  return found;
end;
$$;

revoke all on function public.ibang_reserve_budget_ai(uuid),public.ibang_record_budget_ai_usage(uuid,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.ibang_reserve_budget_ai(uuid),public.ibang_record_budget_ai_usage(uuid,integer,integer,integer) to service_role;
commit;
