begin;
create function public.kelo_crm_reject(p_id uuid,p_seller uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or (auth.jwt()->'app_metadata'->>'kelo_admin') is distinct from 'true' then
    raise exception 'Acceso denegado';
  end if;
  -- Approval and rejection take the same opportunity lock before deciding.
  perform 1 from public.kelo_opportunities where id=p_id for update;
  update public.kelo_claims set status='rejected'
  where opportunity_id=p_id and seller_id=p_seller and status='pending';
  if not found then
    if exists(select from public.kelo_claims where opportunity_id=p_id and seller_id=p_seller and status='rejected') then return; end if;
    raise exception 'Solicitud no disponible';
  end if;
  insert into public.kelo_crm_events(opportunity_id,actor,kind,data)
  values(p_id,auth.uid(),'reject',jsonb_build_object('seller',p_seller));
end $$;
create function public.kelo_crm_my_rejection(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.kelo_claims where opportunity_id=p_id and seller_id=auth.uid() and status='rejected');
$$;
revoke all on function public.kelo_crm_reject(uuid,uuid), public.kelo_crm_my_rejection(uuid) from public,anon;
grant execute on function public.kelo_crm_reject(uuid,uuid), public.kelo_crm_my_rejection(uuid) to authenticated;
commit;
