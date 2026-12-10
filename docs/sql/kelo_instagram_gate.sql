-- KELO Instagram «Comenta 100»: dedupe persistente del follow gate.
-- Ejecutar una vez en Supabase (SQL editor). Sin esta tabla el motor
-- funciona igual con dedupe en memoria; con ella, los claims sobreviven
-- reinicios de Render y el claim es atómico entre procesos (PK).
-- Solo guarda claves de evento (comment/message IDs), sin datos personales
-- ni contenido de mensajes.
create table if not exists public.kelo_instagram_gate_events (
  event_key text primary key,
  created_at timestamptz not null default now()
);

-- RLS activado y sin políticas: solo la service key del backend accede.
alter table public.kelo_instagram_gate_events enable row level security;

-- Limpieza opcional de claims viejos (Meta reintenta hasta 36 h;
-- 30 días es margen de sobra). Correr a mano cuando se quiera:
-- delete from public.kelo_instagram_gate_events where created_at < now() - interval '30 days';
