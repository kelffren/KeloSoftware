-- KELO reservation and mobile notifications. Existing CRM tasks remain the agenda authority.
-- New tables are accessible only via authenticated RPCs or service-role worker.
create table public.kelo_reservations (
  id uuid primary key,
  opportunity_id uuid not null references public.kelo_opportunities(id) on delete cascade,
  creator uuid not null references auth.users(id) on delete cascade,
  product text not null check (length(product) between 1 and 500),
  amount numeric(12,2) not null check (amount >= 0),
  sale_at timestamptz not null,
  confirmation_at timestamptz not null,
  timezone text not null,
  confirmation_task uuid not null references public.kelo_crm_tasks(id) on delete cascade,
  sale_task uuid not null references public.kelo_crm_tasks(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.kelo_push_devices (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 2048),
  subscription jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.kelo_push_deliveries (
  task_id uuid not null references public.kelo_crm_tasks(id) on delete cascade,
  device_id uuid not null references public.kelo_push_devices(id) on delete cascade,
  attempts integer not null default 0,
  lease_until timestamptz not null default '-infinity',
  sent_at timestamptz,
  primary key(task_id,device_id)
);
alter table public.kelo_reservations enable row level security;
alter table public.kelo_push_devices enable row level security;
alter table public.kelo_push_deliveries enable row level security;
revoke all on public.kelo_reservations,public.kelo_push_devices,public.kelo_push_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.kelo_push_devices,public.kelo_push_deliveries to service_role;

-- Authorization mirrors the existing CRM: active assigned seller or admin.
create function public.kelo_crm_reserve(p_id uuid,p_request uuid,p_product text,p_amount numeric,p_sale timestamptz,p_timezone text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  o public.kelo_opportunities;
  a uuid := auth.uid();
  existing public.kelo_reservations;
  c timestamptz;
  ct uuid;
  st uuid;
begin
  if a is null or p_request is null then raise exception 'Acceso denegado'; end if;
  select * into strict o from public.kelo_opportunities where id=p_id for update;
  if not(coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true',false) or exists(
    select from public.kelo_assignments x join public.kelo_team t on t.user_id=x.seller_id
    where (x.account,x.peer)=(o.account,o.peer) and x.seller_id=a and t.active
  )) then raise exception 'Acceso denegado'; end if;
  if p_product is null or length(trim(p_product)) not between 1 and 500 or p_amount is null or p_amount<0
     or p_amount>9999999999.99 or p_amount<>round(p_amount,2) or p_sale is null or p_timezone is null
     or not exists(select from pg_catalog.pg_timezone_names where name=p_timezone) then
    raise exception 'Reserva inválida';
  end if;
  select * into existing from public.kelo_reservations where id=p_request;
  if found then
    if existing.creator<>a or existing.opportunity_id<>p_id or existing.product<>trim(p_product)
       or existing.amount<>p_amount or existing.sale_at<>p_sale or existing.timezone<>p_timezone then
      raise exception 'Solicitud reutilizada con datos distintos';
    end if;
    return jsonb_build_object('id',existing.id,'confirmation_at',existing.confirmation_at,'sale_at',existing.sale_at);
  end if;
  if p_sale<=now() or o.stage in ('won','lost') then raise exception 'La venta debe ser futura y la oportunidad activa'; end if;
  c:=greatest(now(), ((p_sale at time zone p_timezone)::date - 1 + time '10:00') at time zone p_timezone);
  insert into public.kelo_crm_tasks(opportunity_id,kind,due_at) values(p_id,'follow_up',c) returning id into ct;
  insert into public.kelo_crm_tasks(opportunity_id,kind,due_at) values(p_id,'delivery',p_sale) returning id into st;
  insert into public.kelo_reservations(id,opportunity_id,creator,product,amount,sale_at,confirmation_at,timezone,confirmation_task,sale_task)
    values(p_request,p_id,a,trim(p_product),p_amount,p_sale,c,p_timezone,ct,st);
  insert into public.kelo_crm_events(opportunity_id,actor,kind,data)
    values(p_id,a,'schedule',jsonb_build_object('reservation',p_request,'product',trim(p_product),'amount',p_amount,'due_at',p_sale,'confirmation_at',c));
  return jsonb_build_object('id',p_request,'confirmation_at',c,'sale_at',p_sale);
end $$;
revoke all on function public.kelo_crm_reserve(uuid,uuid,text,numeric,timestamptz,text) from public,anon;
grant execute on function public.kelo_crm_reserve(uuid,uuid,text,numeric,timestamptz,text) to authenticated;

-- Enrollment is opt-in. A device moving to another account cannot retain the old owner.
create function public.kelo_crm_push_subscribe(p_subscription jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare e text := p_subscription->>'endpoint'; a uuid := auth.uid();
begin
  if a is null or not(coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true',false)
      or exists(select from public.kelo_team where user_id=a and active)) then raise exception 'Acceso denegado'; end if;
  if e is null or length(e)>2048 or e !~ '^https://([a-z0-9-]+[.])*push[.]apple[.]com/|^https://fcm[.]googleapis[.]com/|^https://updates[.]push[.]services[.]mozilla[.]com/'
     or coalesce(p_subscription#>>'{keys,p256dh}','') !~ '^[A-Za-z0-9_-]{87}$'
     or coalesce(p_subscription#>>'{keys,auth}','') !~ '^[A-Za-z0-9_-]{22}$' then raise exception 'Suscripción inválida'; end if;
  insert into public.kelo_push_devices(owner,endpoint,subscription) values(a,e,p_subscription)
    on conflict(endpoint) do update set owner=excluded.owner,subscription=excluded.subscription,updated_at=now();
  return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.kelo_crm_push_subscribe(jsonb) from public,anon;
grant execute on function public.kelo_crm_push_subscribe(jsonb) to authenticated;

-- Only currently authorized creators receive pending reminders; completed tasks and closed sales are excluded.
-- Durable per-device lease, bounded batches, maximum three retries, 24-hour stale cutoff.
create function public.kelo_reminder_claim()
returns table(task_id uuid,device_id uuid,subscription jsonb,kind text)
language sql security definer set search_path='' as $$
  with pending as (
    select t.id as tid,d.id as did,d.subscription as sub,t.kind
    from public.kelo_reservations r
    join public.kelo_opportunities o on o.id=r.opportunity_id
    join public.kelo_crm_tasks t on t.id in(r.confirmation_task,r.sale_task)
    join public.kelo_push_devices d on d.owner=r.creator
    join auth.users u on u.id=d.owner
    left join public.kelo_push_deliveries l on l.task_id=t.id and l.device_id=d.id
    where t.completed_at is null and o.stage not in ('won','lost')
      and t.due_at<=now() and t.due_at>now()-interval '24 hours'
      and (t.id<>r.confirmation_task or r.sale_at>now())
      and coalesce(l.attempts,0)<3 and l.sent_at is null and coalesce(l.lease_until,'-infinity')<=now()
      and (coalesce(u.raw_app_meta_data->>'kelo_admin'='true',false) or exists(
        select from public.kelo_assignments x join public.kelo_team s on s.user_id=x.seller_id
        where (x.account,x.peer)=(o.account,o.peer) and x.seller_id=d.owner and s.active))
    order by t.due_at,t.id,d.id limit 30
  ), claimed as (
    insert into public.kelo_push_deliveries(task_id,device_id,attempts,lease_until)
    select tid,did,1,now()+interval '5 minutes' from pending
    on conflict(task_id,device_id) do update set attempts=kelo_push_deliveries.attempts+1,lease_until=excluded.lease_until
    where kelo_push_deliveries.sent_at is null and kelo_push_deliveries.attempts<3 and kelo_push_deliveries.lease_until<=now()
    returning kelo_push_deliveries.task_id,kelo_push_deliveries.device_id
  )
  select p.tid,p.did,p.sub,p.kind from pending p join claimed c on (c.task_id,c.device_id)=(p.tid,p.did);
$$;
revoke all on function public.kelo_reminder_claim() from public,anon,authenticated;
grant execute on function public.kelo_reminder_claim() to service_role;
