-- Each opportunity already owns the CRM history for one (account, WhatsApp peer).
-- Serialize numbering only when an opportunity is actually inserted, never on webhook replay.
begin;
lock table public.kelo_opportunities in share row exclusive mode;
create table public.kelo_buyer_counters (
  account text primary key references public.kelo_accounts(id),
  last_number bigint not null check (last_number > 0)
);
create table public.kelo_buyer_numbers (
  opportunity_id uuid primary key references public.kelo_opportunities(id) on delete cascade,
  account text not null references public.kelo_accounts(id),
  number bigint not null check (number > 0),
  unique (account,number)
);
alter table public.kelo_buyer_counters enable row level security;
alter table public.kelo_buyer_numbers enable row level security;
revoke all on public.kelo_buyer_counters,public.kelo_buyer_numbers from public,anon,authenticated;

insert into public.kelo_buyer_numbers(opportunity_id,account,number)
select id,account,row_number() over(partition by account order by created_at,id)
from public.kelo_opportunities;
insert into public.kelo_buyer_counters(account,last_number)
select account,max(number) from public.kelo_buyer_numbers group by account;

create function public.kelo_number_buyer() returns trigger
language plpgsql security definer set search_path='' as $$
declare assigned bigint;
begin
  insert into public.kelo_buyer_counters as counters(account,last_number)
  values(new.account,1)
  on conflict(account) do update set last_number=counters.last_number+1
  returning last_number into assigned;
  insert into public.kelo_buyer_numbers(opportunity_id,account,number)
  values(new.id,new.account,assigned);
  return new;
end $$;
revoke all on function public.kelo_number_buyer() from public,anon,authenticated;
create trigger kelo_number_new_buyer after insert on public.kelo_opportunities
for each row execute function public.kelo_number_buyer();

-- The raw inbox is admin-only. Seller RPCs return only the numbered label.
create function public.kelo_inbox_buyer_labels(p_account text,p_peers text[])
returns table(peer text,label text) language sql stable security definer set search_path='' as $$
  select o.peer,'Comprador '||b.number
  from public.kelo_opportunities o join public.kelo_buyer_numbers b on o.id=b.opportunity_id
  where auth.jwt()->'app_metadata'->>'kelo_admin'='true'
    and o.account=p_account and o.peer=any(p_peers);
$$;
revoke all on function public.kelo_inbox_buyer_labels(text,text[]) from public,anon;
grant execute on function public.kelo_inbox_buyer_labels(text,text[]) to authenticated;

create or replace function public.kelo_crm_queue() returns table(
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
  select o.id,'Comprador '||b.number,o.stage,
    case when w.since is null then 'answered' when w.since<=now()-interval '1 hour' then 'unattended' else 'pending' end,
    w.since,t.due,o.seller_id is null,coalesce(o.seller_id=o.uid,false),o.claimed,o.admin or coalesce(o.seller_id=o.uid,false)
  from threads o join public.kelo_buyer_numbers b on b.opportunity_id=o.id
  left join lateral (select max(at_time) last_out from public.kelo_crm_clock m where (m.account,m.peer)=(o.account,o.peer) and direction='out') r on true
  left join lateral (select min(at_time) since from public.kelo_crm_clock m where (m.account,m.peer)=(o.account,o.peer) and direction='in' and (r.last_out is null or at_time>r.last_out)) w on true
  left join lateral (select min(due_at) due from public.kelo_crm_tasks where opportunity_id=o.id and completed_at is null and (o.admin or o.uid=o.seller_id)) t on true
  order by coalesce(t.due<=now(),false) desc, w.since asc nulls last,t.due,o.created_at,o.id;
$$;

create or replace function public.kelo_crm_agenda()
returns table(id uuid,opportunity_id uuid,label text,kind text,due_at timestamptz)
language sql stable security definer set search_path='' as $$
  select t.id,o.id,'Comprador '||b.number,t.kind,t.due_at
  from public.kelo_crm_tasks t join public.kelo_opportunities o on o.id=t.opportunity_id join public.kelo_buyer_numbers b on b.opportunity_id=o.id
  where t.completed_at is null and (auth.jwt()->'app_metadata'->>'kelo_admin'='true' or exists(
    select from public.kelo_assignments a join public.kelo_team s on a.seller_id=s.user_id where
    (a.account,a.peer)=(o.account,o.peer) and s.active and s.user_id=auth.uid()))
  order by t.due_at,t.id;
$$;
commit;
