-- Private balances. One token is one minute of active study. Money in USD cents.
create schema kelo_study;
revoke all on schema kelo_study from public, anon, authenticated;
create table kelo_study.settings (
 id boolean primary key default true check(id),
 daily int not null default 15 check(daily between 1 and 1440),
 weekly int not null default 75 check(weekly between 1 and 10080),
 gems int not null default 20 check(gems between 1 and 100000),
 bonus int not null default 5 check(bonus between 0 and 60),
 instructions text not null default '' check(length(instructions)<=350),
 prices jsonb not null default '{"m5":49,"m10":79,"m20":129,"m30":169,"m40":199,"m50":229,"m60":249,"d1":299,"d2":449,"d3":549,"d7":799,"d14":1099,"d30":1499}',
 changed_by uuid, changed_at timestamptz default now()
);
insert into kelo_study.settings default values;
create table kelo_study.balances (
 owner text primary key, code uuid unique not null default gen_random_uuid(),
 day_key date, week_key date, today int not null default 0, week int not null default 0,
 paid int not null default 0 check(paid>=0), reward int not null default 0,
 pass_until timestamptz, claim_day date, claim_id uuid,
 last_tick timestamptz, last_id uuid
);
create table kelo_study.orders (
 id uuid primary key default gen_random_uuid(), student uuid not null references kelo_study.balances(code),
 sku text not null, cents int not null, created timestamptz not null default now(),
 status text not null default 'pending', reviewer uuid, reviewed timestamptz, receipt text unique
);
create unique index one_pending on kelo_study.orders(student) where status='pending';
alter table kelo_study.settings enable row level security;
alter table kelo_study.balances enable row level security;
alter table kelo_study.orders enable row level security;

create function public.kelo_study_time(action text, data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 cfg kelo_study.settings;
 b kelo_study.balances;
 o kelo_study.orders;
 who text; sku text; cost int; amount int; used int; delta int;
 ts timestamptz:=clock_timestamp();
 today_key date:=(ts at time zone 'America/New_York')::date;
 monday date:=date_trunc('week',today_key::timestamp)::date;
 is_admin boolean:=coalesce(auth.jwt()->'app_metadata'->>'kelo_admin','')='true' and auth.uid() is not null;
begin
 select * into cfg from kelo_study.settings;
 if action in ('panel','save','approve','reject','grant') then
   if not is_admin then raise exception 'admin required' using errcode='42501'; end if;
   if action='save' then
     if jsonb_typeof(data->'prices') is distinct from 'object' or
        (select count(*) from jsonb_object_keys(data->'prices'))<>13 then raise exception 'invalid prices'; end if;
     for sku in select jsonb_object_keys(cfg.prices) loop
       cost:=(data->'prices'->>sku)::int;
       if cost is null or cost not between 1 and 1000000 then raise exception 'invalid price'; end if;
     end loop;
     if (data->'prices'->>'d30')::int >= 2*(data->'prices'->>'d14')::int then raise exception 'monthly price';end if;
     update kelo_study.settings set daily=(data->>'daily')::int,weekly=(data->>'weekly')::int,
       bonus=(data->>'bonus')::int,gems=(data->>'gems')::int,prices=data->'prices',
       instructions=trim(data->>'instructions'), changed_by=auth.uid(),changed_at=ts returning * into cfg;
   elsif action='grant' then
     amount:=(data->>'minutes')::int;
     if amount is null or amount not between 1 and 1440 or data->>'id' is null then raise exception 'invalid credit';end if;
     insert into kelo_study.orders(id,student,sku,cents,status,reviewer,reviewed)
       values((data->>'id')::uuid,(data->>'code')::uuid,'m'||amount,0,'gift',auth.uid(),ts) on conflict do nothing;
     if found then update kelo_study.balances set paid=paid+amount*60 where code=(data->>'code')::uuid;end if;
   elsif action in ('approve','reject') then
     select * into o from kelo_study.orders where id=(data->>'id')::uuid;
     if not found then raise exception 'order missing';end if;
     select * into b from kelo_study.balances where code=o.student for update;
     update kelo_study.orders set status=case when action='approve' then 'approved' else 'rejected' end,
      reviewer=auth.uid(),reviewed=ts,receipt=case when action='approve' then lower(trim(data->>'receipt')) end
      where id=o.id and status='pending' returning * into o;
     if found and action='approve' then
       if o.receipt is null or length(o.receipt) not between 4 and 100 then raise exception 'receipt required'; end if;
       amount:=substr(o.sku,2)::int;
       if left(o.sku,1)='m' then
         update kelo_study.balances set paid=paid+amount*60 where code=b.code;
       else
         update kelo_study.balances set pass_until=greatest(pass_until,ts)+make_interval(hours=>amount*24) where code=b.code;
       end if;
     end if;
   end if;
   return jsonb_build_object('config',to_jsonb(cfg)-'changed_by','orders',coalesce((
     select jsonb_agg(t) from (select id,student,orders.sku,cents,created,status from kelo_study.orders
       where status='pending' order by created limit 100)t),'[]'::jsonb));
 end if;
 if action='config' then return to_jsonb(cfg)-'changed_by'; end if;
 if action not in ('status','tick','order','cancel','redeem') or action is null then raise exception 'unknown action'; end if;
 if auth.uid() is not null then who:='user:'||auth.uid();
 elsif (data->>'key') ~ '^[0-9a-f]{64}$' then who:='device:'||encode(sha256(convert_to(data->>'key','UTF8')),'hex');
 else raise exception 'missing identity';end if;
 insert into kelo_study.balances(owner) values(who) on conflict do nothing;
 select * into b from kelo_study.balances where owner=who for update;
 if b.day_key is distinct from today_key then b.today:=0; b.day_key:=today_key;b.reward:=0;end if;
 if b.week_key is distinct from monday then b.week:=0;b.week_key:=monday;end if;
 if action='tick' and (data->>'id')::uuid is not null and b.last_id is distinct from (data->>'id')::uuid then
   delta:=least(30,greatest(0,(data->>'seconds')::int));
   if b.last_tick is not null then
     delta:=least(delta,greatest(0,floor(extract(epoch from ts-b.last_tick))::int));
   end if;
   if coalesce(b.pass_until,ts)<=ts then
     used:=greatest(0,least(delta,cfg.daily*60-b.today,cfg.weekly*60-b.week));
     b.today:=b.today+used;b.week:=b.week+used;delta:=delta-used;
     used:=least(delta,b.reward);b.reward:=b.reward-used;
     b.paid:=greatest(0,b.paid-(delta-used));
   end if;
   if b.last_tick is null or ts-b.last_tick>=interval '1 second' then b.last_tick:=date_trunc('second',ts);end if;
   b.last_id:=(data->>'id')::uuid;
 elsif action='redeem' then
   -- Gemas locales: promoción limitada, nunca convertible a saldo de pago.
   if b.claim_day is distinct from today_key and cfg.bonus>0 and (data->>'id')::uuid is not null
     and (data->>'gems')::int=cfg.gems and (data->>'bonus')::int=cfg.bonus then
     b.claim_day:=today_key;b.claim_id:=(data->>'id')::uuid;b.reward:=cfg.bonus*60;
   end if;
 elsif action='order' then
   sku:=data->>'sku';cost:=(cfg.prices->>sku)::int;
   if cost is null or cost is distinct from (data->>'cents')::int then raise exception 'price changed';end if;
   if (select count(*) from kelo_study.orders where student=b.code and created>ts-interval '1 day')>=12 then raise exception 'too many requests';end if;
   insert into kelo_study.orders(student,sku,cents) values(b.code,sku,cost) on conflict do nothing;
 elsif action='cancel' then
   update kelo_study.orders set status='cancelled' where student=b.code and id=(data->>'id')::uuid and status='pending';
 end if;
 update kelo_study.balances set today=b.today,week=b.week,day_key=b.day_key,week_key=b.week_key,
  reward=b.reward,paid=b.paid,last_tick=b.last_tick,last_id=b.last_id,claim_id=b.claim_id,claim_day=b.claim_day where owner=who;
 return jsonb_build_object('config',to_jsonb(cfg)-'changed_by','code',b.code,'today',b.today,'week',b.week,
 'paid',b.paid,'reward',b.reward,'until',b.pass_until,'now',ts,'day',b.day_key,'monday',b.week_key,
 'claimed',coalesce(b.claim_day=today_key,false),'claimId',b.claim_id,'admin',is_admin,
 'order',(select jsonb_build_object('id',id,'sku',orders.sku,'cents',cents,'status',status) from kelo_study.orders where student=b.code and status<>'gift' order by created desc limit 1));
end $$;
revoke all on function public.kelo_study_time(text,jsonb) from public;
grant execute on function public.kelo_study_time(text,jsonb) to anon,authenticated;
