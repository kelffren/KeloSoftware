-- KELO Library · Panel «KELO en vivo» sin Render (orden fundador 2026-12-13:
-- ningún clic visible espera a Render dormido). RPC de SOLO agregados con la
-- misma forma que pintaba /library-api/leads/count + /sequence/status.
-- Mismo candado que kelo_dashboard(): admin o equipo activo. Nunca devuelve
-- correos ni nombres. Aplicar en Supabase SQL editor tal cual.
begin;
create or replace function public.kelo_library_panel() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  viewer uuid := auth.uid();
  boss boolean := coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true', false);
  result jsonb;
begin
  if viewer is null or not (boss or exists(
    select from public.kelo_team where user_id=viewer and active))
  then raise exception 'Acceso denegado'; end if;

  with pasos as (select generate_series(1,7) as step),
  enviados as (
    select step, count(*)::int n,
           count(*) filter (where pixel)::int con_pixel
    from public.library_sequence_sends where status='sent' group by step),
  clics_video as (
    select step, count(distinct lower(email))::int unicos
    from public.library_sequence_clicks where kind='video' group by step),
  aperturas as (
    select o.step, count(distinct lower(o.email))::int unicos,
           coalesce(sum(o.opens),0)::int total
    from public.library_sequence_opens o
    join public.library_sequence_sends s
      on lower(s.email)=lower(o.email) and s.step=o.step and s.status='sent'
    group by o.step)
  select jsonb_build_object(
    'ok', true,
    'correos', jsonb_build_object(
      'ok', true,
      'total', (select count(*)::int from public.library_leads),
      'porLibro', coalesce((select jsonb_object_agg(book, n) from (
        select book, count(*)::int n from public.library_leads group by book) b), '{}'::jsonb),
      'ultimo', (select max(created_at) from public.library_leads)),
    'secuencia', jsonb_build_object(
      'ok', true,
      'bajas', (select count(*)::int from public.library_sequence_optouts),
      'enviadosPorPaso', coalesce((select jsonb_object_agg(p.step::text, coalesce(e.n,0))
        from pasos p left join enviados e using(step)), '{}'::jsonb),
      'descargas', jsonb_build_object(
        'unicas', (select count(distinct lower(email))::int
                   from public.library_sequence_clicks where kind='descarga'),
        'total', (select coalesce(sum(clicks),0)::int
                  from public.library_sequence_clicks where kind='descarga')),
      'videoClics', jsonb_build_object(
        'unicos', (select coalesce(sum(unicos),0)::int from clics_video),
        'entregados', (select coalesce(sum(n),0)::int from enviados),
        'porcentaje', case when (select coalesce(sum(n),0) from enviados) > 0
          then round((select coalesce(sum(unicos),0)::numeric from clics_video)
               / (select sum(n) from enviados) * 1000) / 10 end,
        'porPaso', coalesce((select jsonb_object_agg(p.step::text, jsonb_build_object(
            'clicsUnicos', coalesce(c.unicos,0),
            'entregados', coalesce(e.n,0),
            'porcentaje', case when coalesce(e.n,0) > 0
              then round(coalesce(c.unicos,0)::numeric / e.n * 1000) / 10 end))
          from pasos p left join enviados e using(step)
          left join clics_video c using(step)), '{}'::jsonb)),
      'aperturas', jsonb_build_object(
        'unicos', (select coalesce(sum(unicos),0)::int from aperturas),
        'total', (select coalesce(sum(total),0)::int from aperturas),
        'entregados', (select coalesce(sum(con_pixel),0)::int from enviados),
        'porcentaje', case when (select coalesce(sum(con_pixel),0) from enviados) > 0
          then round((select coalesce(sum(unicos),0)::numeric from aperturas)
               / (select sum(con_pixel) from enviados) * 1000) / 10 end,
        'porPaso', coalesce((select jsonb_object_agg(p.step::text, jsonb_build_object(
            'unicos', coalesce(a.unicos,0),
            'total', coalesce(a.total,0),
            'entregados', coalesce(e.con_pixel,0),
            'porcentaje', case when coalesce(e.con_pixel,0) > 0
              then round(coalesce(a.unicos,0)::numeric / e.con_pixel * 1000) / 10 end))
          from pasos p left join enviados e using(step)
          left join aperturas a using(step)), '{}'::jsonb))
    )
  ) into result;
  return result;
end $$;
revoke all on function public.kelo_library_panel() from public, anon;
grant execute on function public.kelo_library_panel() to authenticated;
commit;
