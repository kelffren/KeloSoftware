-- Receipts and the CRM action commit together. Concurrent insertions wait for the first writer.
create table public.kelo_crm_receipts (
  actor uuid not null,
  request_id uuid not null,
  fingerprint bytea not null,
  primary key (actor, request_id)
);
alter table public.kelo_crm_receipts enable row level security;
revoke all on public.kelo_crm_receipts from public, anon, authenticated;

create function public.kelo_crm_action_once(p_id uuid, p_action text, p_data jsonb, p_request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  mark bytea := sha256(convert_to(jsonb_build_array(p_id,p_action,p_data)::text,'UTF8'));
begin
  if owner_id is null or p_request is null or p_action is null or
     p_action not in ('claim','approve','assign','profile','note','schedule','complete') then
    raise exception 'Solicitud inválida';
  end if;
  insert into public.kelo_crm_receipts(actor,request_id,fingerprint) values(owner_id,p_request,mark)
    on conflict do nothing;
  if found then
    -- Existing CRM authorization, validation and event creation remain authoritative.
    return public.kelo_crm_action(p_id,p_action,p_data);
  end if;
  if not exists(select from public.kelo_crm_receipts
                where actor=owner_id and request_id=p_request and fingerprint=mark) then
    raise exception 'Solicitud reutilizada con datos distintos';
  end if;
  return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.kelo_crm_action_once(uuid,text,jsonb,uuid) from public,anon;
grant execute on function public.kelo_crm_action_once(uuid,text,jsonb,uuid) to authenticated;
