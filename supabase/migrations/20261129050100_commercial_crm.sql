-- Extends the WhatsApp pilot and its unique (account, peer) opportunity.
alter table public.kelo_opportunities drop constraint kelo_opportunities_stage_check;
update public.kelo_opportunities set stage=case stage when 'warm' then 'interested' else 'negotiation' end where stage in ('warm','hot');
alter table public.kelo_opportunities add check(stage in ('new','contacted','interested','negotiation','delivery','won','lost')),
  add column tags text not null default '', add column products text not null default '';

create table public.kelo_crm_tasks (
  id uuid primary key default gen_random_uuid(), opportunity_id uuid not null references public.kelo_opportunities,
  kind text not null check(kind in ('call','delivery','follow_up')), due_at timestamptz not null,
  completed_at timestamptz
);
create index on public.kelo_crm_tasks(opportunity_id,due_at) where completed_at is null;
create table public.kelo_crm_events (
  id bigint generated always as identity primary key, opportunity_id uuid not null references public.kelo_opportunities,
  actor uuid, kind text not null, data jsonb not null, created_at timestamptz not null default now()
);
create index on public.kelo_crm_events(opportunity_id,id desc);
alter table public.kelo_crm_events enable row level security;
alter table public.kelo_crm_tasks enable row level security;
revoke all on public.kelo_crm_tasks,public.kelo_crm_events from anon,authenticated;
create index if not exists kelo_message_thread_time on public.kelo_messages(account,peer,ts);
create view public.kelo_crm_clock as
  select account,peer,direction,id,sender_id,to_timestamp(case when ts>100000000000 then ts/1000.0 else ts end) at_time
  from public.kelo_messages;
revoke all on public.kelo_crm_clock from public,anon,authenticated;

create function public.kelo_crm_queue() returns table(
  id uuid,label text,stage text,attention text,waiting_since timestamptz,next_due timestamptz,
  available boolean,mine boolean,requested boolean,can_edit boolean
) language sql stable security definer set search_path='' as $$
  with viewer as (select auth.uid() uid, coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true',false) admin),
  threads as (
    select o.*,v.uid,v.admin,a.seller_id,
      exists(select from public.kelo_claims c where c.opportunity_id=o.id and c.seller_id=v.uid and c.status='pending') claimed
    from public.kelo_opportunities o cross join viewer v left join public.kelo_assignments a using(account,peer)
    where v.admin or (exists(select from public.kelo_team t where t.user_id=v.uid and t.active)
      and (a.seller_id=v.uid or (a.seller_id is null and o.stage not in ('won','lost'))))
  )
  select o.id,case when o.admin then o.peer else 'Cliente '||left(o.id::text,8) end,o.stage,
    case when w.since is null then 'answered' when w.since<=now()-interval '1 hour' then 'unattended' else 'pending' end,
    w.since,t.due,o.seller_id is null,coalesce(o.seller_id=o.uid,false),o.claimed,o.admin or coalesce(o.seller_id=o.uid,false)
  from threads o
  left join lateral (select max(at_time) last_out from public.kelo_crm_clock m where (m.account,m.peer)=(o.account,o.peer) and direction='out') r on true
  left join lateral (select min(at_time) since from public.kelo_crm_clock m where (m.account,m.peer)=(o.account,o.peer) and direction='in' and (r.last_out is null or at_time>r.last_out)) w on true
  left join lateral (select min(due_at) due from public.kelo_crm_tasks where opportunity_id=o.id and completed_at is null and (o.admin or o.uid=o.seller_id)) t on true
  order by coalesce(t.due<=now(),false) desc, w.since asc nulls last,t.due,o.created_at,o.id;
$$;

create function public.kelo_crm_action(p_id uuid,p_action text,p_data jsonb default '{}') returns jsonb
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
      return jsonb_build_object('stage',o.stage,'tags',o.tags,'products',o.products,
        'messages',coalesce((select jsonb_agg(to_jsonb(m) order by at_time,id) from (
          select id,c.at_time,direction,case when is_admin then b.body else regexp_replace(regexp_replace(b.body,'([+]?[0-9][ ().-]*){7,}','[número oculto]','g'),'[[:alnum:]_.+%-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}','[correo oculto]','gi') end body
          from public.kelo_crm_clock c join public.kelo_messages b using(account,peer,id,direction)
          where (c.account,c.peer)=(o.account,o.peer) order by c.at_time desc,id desc limit 200)m),'[]'),
        'tasks',coalesce((select jsonb_agg(to_jsonb(t) order by due_at) from public.kelo_crm_tasks t where opportunity_id=p_id and completed_at is null),'[]'),
        'events',coalesce((select jsonb_agg(to_jsonb(e) order by id desc) from (select id,created_at,kind,data from public.kelo_crm_events where opportunity_id=p_id order by id desc limit 200)e),'[]'),
        'claims',case when is_admin then coalesce((select jsonb_agg(jsonb_build_object('seller',user_id,'name',display_name)) from public.kelo_claims join public.kelo_team on user_id=seller_id where opportunity_id=p_id and status='pending' and active),'[]') else '[]'::jsonb end);
    when 'profile' then
      if not (p_data ?& array['stage','tags','products']) or length(p_data->>'tags')>500 or length(p_data->>'products')>500 then raise exception 'Ficha inválida'; end if;
      update public.kelo_opportunities set stage=p_data->>'stage',tags=p_data->>'tags',products=p_data->>'products' where id=p_id;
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
revoke all on function public.kelo_crm_queue(), public.kelo_crm_action(uuid,text,jsonb) from public,anon;
grant execute on function public.kelo_crm_queue(), public.kelo_crm_action(uuid,text,jsonb) to authenticated;
-- Durable send reservations prevent a repeated request from sending a second message.
create table public.kelo_crm_sends (
  id uuid primary key, opportunity_id uuid not null references public.kelo_opportunities,
  actor uuid not null, created_at timestamptz not null default now()
);
alter table public.kelo_crm_sends enable row level security;
revoke all on public.kelo_crm_sends from anon,authenticated;

create function public.kelo_crm_reserve_send(p_id uuid,p_request uuid,p_actor uuid,p_account text)
returns text language plpgsql security definer set search_path='' as $$
declare o public.kelo_opportunities;
begin
  select * into strict o from public.kelo_opportunities where id=p_id and account=p_account for update;
  if not exists(select from auth.users where id=p_actor and raw_app_meta_data->>'kelo_admin'='true')
    and not exists(select from public.kelo_assignments a join public.kelo_team t on t.user_id=a.seller_id where (a.account,a.peer)=(o.account,o.peer) and t.active and t.user_id=p_actor)
    then raise exception 'Acceso denegado'; end if;
  if not exists(select from public.kelo_crm_clock where (account,peer)=(o.account,o.peer) and direction='in' and at_time>now()-interval '24 hours')
    then raise exception 'Fuera de la ventana de 24 horas'; end if;
  insert into public.kelo_crm_sends values(p_request,p_id,p_actor,now());
  return o.peer;
end; $$;
revoke all on function public.kelo_crm_reserve_send(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.kelo_crm_reserve_send(uuid,uuid,uuid,text) to service_role;
