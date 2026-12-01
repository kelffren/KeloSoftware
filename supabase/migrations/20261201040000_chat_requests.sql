begin;
alter table public.kelo_opportunities add column buyer_name text not null default '' check(length(buyer_name)<=100);

create function public.kelo_crm_requests() returns table (
  opportunity_id uuid, label text, seller uuid, seller_name text, requested_at timestamptz
) language sql stable security definer set search_path='' as $$
  select c.opportunity_id,'Comprador '||b.number,c.seller_id,t.display_name,c.created_at
  from public.kelo_claims c join public.kelo_team t on t.user_id=c.seller_id
  join public.kelo_buyer_numbers b on b.opportunity_id=c.opportunity_id
  join public.kelo_opportunities o on o.id=c.opportunity_id
  where auth.jwt()->'app_metadata'->>'kelo_admin'='true' and t.active and c.status='pending'
    and o.stage not in ('won','lost')
    and not exists(select from public.kelo_assignments a where (a.account,a.peer)=(o.account,o.peer))
  order by c.created_at,c.opportunity_id,c.seller_id;
$$;
create function public.kelo_crm_lookup(p_account text,p_peer text) returns uuid
language sql stable security definer set search_path='' as $$
  select o.id from public.kelo_opportunities o where o.account=p_account and o.peer=p_peer
    and auth.jwt()->'app_metadata'->>'kelo_admin'='true';
$$;
revoke all on function public.kelo_crm_requests(),public.kelo_crm_lookup(text,text) from public,anon;
grant execute on function public.kelo_crm_requests(),public.kelo_crm_lookup(text,text) to authenticated;

create or replace function public.kelo_crm_action(p_id uuid,p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  o public.kelo_opportunities; actor_id uuid:=auth.uid(); owner_id uuid; seller uuid;
  is_admin boolean:=coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true',false);
  event_data jsonb:='{}'; task public.kelo_crm_tasks;
begin
  if actor_id is null or not(is_admin or exists(select from public.kelo_team where user_id=actor_id and active)) then raise exception 'Acceso denegado'; end if;
  select * into strict o from public.kelo_opportunities where id=p_id for update;
  select seller_id into owner_id from public.kelo_assignments where (account,peer)=(o.account,o.peer);
  if p_action='claim' then
    if is_admin or owner_id is not null or o.stage in ('won','lost') then raise exception 'Oportunidad no disponible'; end if;
    insert into public.kelo_claims(opportunity_id,seller_id) values(p_id,actor_id) on conflict do nothing;
    if not found then return '{"ok":true}'; end if;
  elsif p_action in ('approve','assign') then
    seller:=(p_data->>'seller')::uuid;
    if not is_admin or not exists(select from public.kelo_team where user_id=seller and active) or o.stage in ('won','lost') then raise exception 'Asignación inválida'; end if;
    if p_action='approve' and (owner_id is not null or not exists(select from public.kelo_claims where opportunity_id=p_id and seller_id=seller and status='pending')) then raise exception 'Solicitud no disponible'; end if;
    insert into public.kelo_assignments(account,peer,seller_id) values(o.account,o.peer,seller)
      on conflict(account,peer) do update set seller_id=excluded.seller_id,assigned_at=now();
    update public.kelo_claims set status=case when seller_id=seller then 'approved' else 'rejected' end where opportunity_id=p_id and status='pending';
    event_data:=jsonb_build_object('seller',seller,'previous',owner_id);
  else
    if not is_admin and owner_id is distinct from actor_id then raise exception 'Acceso denegado'; end if;
    case p_action
    when 'detail' then
      return jsonb_build_object('name',o.buyer_name,'phone',case when is_admin then o.peer end,'stage',o.stage,'tags',o.tags,'products',o.products,
        'messages',coalesce((select jsonb_agg(to_jsonb(m) order by at_time,id) from (
          select id,c.at_time,direction,case when is_admin then b.body else regexp_replace(regexp_replace(b.body,'([+]?[0-9][ ().-]*){7,}','[número oculto]','g'),'[[:alnum:]_.+%-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}','[correo oculto]','gi') end body
          from public.kelo_crm_clock c join public.kelo_messages b using(account,peer,id,direction)
          where (c.account,c.peer)=(o.account,o.peer) order by c.at_time desc,id desc limit 200)m),'[]'),
        'tasks',coalesce((select jsonb_agg(to_jsonb(t) order by due_at) from public.kelo_crm_tasks t where opportunity_id=p_id and completed_at is null),'[]'),
        'events',coalesce((select jsonb_agg(to_jsonb(e) order by id desc) from (select id,created_at,kind,data from public.kelo_crm_events where opportunity_id=p_id order by id desc limit 200)e),'[]'),
        'claims',case when is_admin then coalesce((select jsonb_agg(jsonb_build_object('seller',user_id,'name',display_name)) from public.kelo_claims join public.kelo_team on user_id=seller_id where opportunity_id=p_id and status='pending' and active),'[]') else '[]'::jsonb end);
    when 'profile' then
      if not (p_data ?& array['stage','tags','products']) or length(p_data->>'tags')>500 or length(p_data->>'products')>500 then raise exception 'Ficha inválida'; end if;
      if p_data ? 'name' and (jsonb_typeof(p_data->'name') <> 'string' or length(p_data->>'name')>100) then raise exception 'Nombre inválido'; end if;
      update public.kelo_opportunities set buyer_name=coalesce(trim(p_data->>'name'),o.buyer_name),stage=p_data->>'stage',tags=p_data->>'tags',products=p_data->>'products' where id=p_id;
      event_data:=jsonb_build_object('previous_stage',o.stage,'stage',p_data->>'stage','tags',p_data->>'tags','products',p_data->>'products');
    when 'note' then
      if coalesce(length(trim(p_data->>'text')),0) not between 1 and 2000 then raise exception 'Nota inválida'; end if;
      event_data:=jsonb_build_object('text',trim(p_data->>'text'));
    when 'schedule' then
      insert into public.kelo_crm_tasks(opportunity_id,kind,due_at) values(p_id,p_data->>'kind',(p_data->>'due')::timestamptz) returning * into task;
      event_data:=to_jsonb(task);
    when 'complete' then
      update public.kelo_crm_tasks set completed_at=now() where id=(p_data->>'task')::uuid and opportunity_id=p_id and completed_at is null returning * into task;
      if not found then raise exception 'Tarea no disponible'; end if;
      event_data:=to_jsonb(task);
    else raise exception 'Acción desconocida';
    end case;
  end if;
  insert into public.kelo_crm_events(opportunity_id,actor,kind,data) values(p_id,actor_id,p_action,event_data);
  return '{"ok":true}';
end; $$;
commit;
