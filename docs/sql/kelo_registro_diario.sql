-- Cobros · Registro Diario Rápido. Ejecutar UNA vez en Supabase (SQL editor).
-- Hasta aplicarla, el registro funciona y persiste en el teléfono
-- (localStorage) y la UI dice «Guardado en este teléfono». Al aplicarla,
-- sincroniza entre dispositivos vía las RPC de abajo. Sin secretos.
create table if not exists public.kelo_registro_diario (
  owner uuid not null,
  id text not null,
  fecha date not null,
  entry jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);
create index if not exists kelo_registro_diario_fecha
  on public.kelo_registro_diario (owner, fecha desc);
alter table public.kelo_registro_diario enable row level security;
-- Sin políticas: solo las RPC security definer (con auth.uid) acceden.

create or replace function public.kelo_registro_diario_upsert(p_entry jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Acceso denegado'; end if;
  insert into public.kelo_registro_diario(owner, id, fecha, entry, updated_at)
  values (auth.uid(), p_entry->>'id', (p_entry->>'date')::date, p_entry, now())
  on conflict (owner, id) do update
    set fecha = excluded.fecha, entry = excluded.entry, updated_at = now();
end $$;

create or replace function public.kelo_registro_diario_list()
returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(entry order by fecha, id), '[]'::jsonb)
  from public.kelo_registro_diario where owner = auth.uid();
$$;

create or replace function public.kelo_registro_diario_delete(p_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Acceso denegado'; end if;
  delete from public.kelo_registro_diario where owner = auth.uid() and id = p_id;
end $$;

revoke all on function public.kelo_registro_diario_upsert(jsonb),
  public.kelo_registro_diario_list(), public.kelo_registro_diario_delete(text) from public, anon;
grant execute on function public.kelo_registro_diario_upsert(jsonb),
  public.kelo_registro_diario_list(), public.kelo_registro_diario_delete(text) to authenticated;
