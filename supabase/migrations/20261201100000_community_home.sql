begin;
create function public.kelo_home() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  viewer uuid:=auth.uid();
  boss boolean:=coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true',false);
  result jsonb;
begin
  if viewer is null or not (boss or exists(select from public.kelo_team where user_id=viewer and active)) then raise exception 'Acceso denegado'; end if;
  with members as (
    select t.display_name as name from public.kelo_team t where t.active order by t.display_name,t.user_id limit 12
  ), candidate as (
    select q.id,q.label,q.mine,q.requested from public.kelo_crm_queue() q
    where q.stage not in ('won','lost') and (q.mine or q.available) and not public.kelo_crm_my_rejection(q.id)
    order by q.mine desc,q.requested desc,q.waiting_since nulls last,q.id limit 1
  ), activity as (
    select e.kind,e.created_at as at from public.kelo_crm_events e where e.kind in ('claim','approve','assign','schedule','complete')
      and (boss or e.actor=viewer or exists(select from public.kelo_opportunities o join public.kelo_assignments a using(account,peer)
        where o.id=e.opportunity_id and a.seller_id=viewer))
    order by e.id desc limit 8
  )
  select jsonb_build_object('team',coalesce((select jsonb_agg(name) from members),'[]'::jsonb),
    'candidate',(select to_jsonb(candidate) from candidate),'requests',case when boss then (select count(*) from public.kelo_crm_requests()) else 0 end,
    'activity',coalesce((select jsonb_agg(to_jsonb(activity) order by at desc) from activity),'[]'::jsonb))
    into result;
  return result;
end $$;
revoke all on function public.kelo_home() from public,anon;
grant execute on function public.kelo_home() to authenticated;
commit;
