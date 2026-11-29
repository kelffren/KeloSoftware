create function public.kelo_crm_agenda()
returns table(id uuid,opportunity_id uuid,label text,kind text,due_at timestamptz)
language sql stable security definer set search_path='' as $$
  select t.id,o.id,case when auth.jwt()->'app_metadata'->>'kelo_admin'='true' then o.peer else 'Cliente '||left(o.id::text,8) end,t.kind,t.due_at
  from public.kelo_crm_tasks t join public.kelo_opportunities o on o.id=t.opportunity_id
  where t.completed_at is null and (auth.jwt()->'app_metadata'->>'kelo_admin'='true' or exists(
    select from public.kelo_assignments a join public.kelo_team s on a.seller_id=s.user_id where
    (a.account,a.peer)=(o.account,o.peer) and s.active and s.user_id=auth.uid()))
  order by t.due_at,t.id;
$$;
revoke all on function public.kelo_crm_agenda() from public,anon;
grant execute on function public.kelo_crm_agenda() to authenticated;
