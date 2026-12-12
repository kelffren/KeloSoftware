-- KELO Dashboard: agregados honestos de reservas para Inicio.
-- No hay tabla de ventas/cobros: la cifra es «Reservado hoy» = suma de
-- amount de reservas creadas hoy (zona horaria de cada reserva).
-- Aplicar manualmente en Supabase (no hay workflow de migraciones);
-- el cliente cae a RPCs existentes si esta función no existe.
begin;
create function public.kelo_dashboard() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  viewer uuid := auth.uid();
  boss boolean := coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true', false);
  result jsonb;
begin
  if viewer is null or not (boss or exists(
    select from public.kelo_team where user_id=viewer and active))
  then raise exception 'Acceso denegado'; end if;

  with visible as (
    select r.* from public.kelo_reservations r
    where boss or r.creator=viewer or exists(
      select from public.kelo_opportunities o
      join public.kelo_assignments a using(account,peer)
      where o.id=r.opportunity_id and a.seller_id=viewer)
  ), dias as (
    select generate_series(0,6) as d
  )
  select jsonb_build_object(
    'me', (select display_name from public.kelo_team where user_id=viewer),
    'team', coalesce((select jsonb_agg(display_name order by display_name)
      from (select display_name from public.kelo_team where active
            order by display_name,user_id limit 12) t), '[]'::jsonb),
    'requests', case when boss then (select count(*) from public.kelo_crm_requests()) else 0 end,
    'reservado_hoy', coalesce((select sum(amount) from visible
      where (created_at at time zone timezone)::date
          = (now() at time zone timezone)::date), 0),
    'reservas_hoy', (select count(*) from visible
      where (sale_at at time zone timezone)::date
          = (now() at time zone timezone)::date),
    'serie_7d', (select jsonb_agg(coalesce(s.total,0) order by dias.d desc)
      from dias left join (
        select (now() at time zone timezone)::date
               - (created_at at time zone timezone)::date as d,
               sum(amount) as total
        from visible
        where created_at > now() - interval '7 days'
        group by 1) s on s.d=dias.d)
  ) into result;
  return result;
end $$;
revoke all on function public.kelo_dashboard() from public,anon;
grant execute on function public.kelo_dashboard() to authenticated;
commit;
