-- KELO Time Rush · PvP: historial de batallas (opcional)
-- ============================================================================
-- QUÉ ES: una fila por batalla terminada, para métricas y aprendizaje
-- (precisión, revanchas, invitados que luego se registran).
--
-- IMPORTANTE: el PvP funciona SIN esta tabla. El backend guarda cada
-- resultado en modo "best-effort": si la tabla no existe, el insert falla en
-- silencio y la partida termina igual. Aplícala cuando quieras empezar a
-- medir; no es un requisito para jugar.
--
-- PRIVACIDAD: solo apodos elegidos por los jugadores y números de la
-- partida. Sin correos, sin IPs, sin tokens, sin datos de KELO Business OS.
-- RLS activado y SIN políticas públicas: solo el service role del backend
-- (que ya usa server.mjs vía store('pvp_matches')) puede leer/escribir.
-- ============================================================================

create table if not exists public.kelo_pvp_matches (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  host_name     text not null,
  guest_name    text not null,
  host_score    integer not null default 0,
  guest_score   integer not null default 0,
  host_accuracy numeric(5,4) not null default 0,  -- 0.0000 … 1.0000
  guest_accuracy numeric(5,4) not null default 0,
  winner        text check (winner in ('host', 'guest', 'draw')), -- null = abandono mutuo
  duration_s    integer not null default 0,
  rematch       boolean not null default false,   -- true si era una revancha
  meta          jsonb not null default '{}'::jsonb -- motivo, aciertos, tiempos medios…
);

comment on table public.kelo_pvp_matches is
  'KELO Time Rush PvP: una fila por batalla terminada (best-effort desde el backend de Render).';

create index if not exists kelo_pvp_matches_created_at_idx
  on public.kelo_pvp_matches (created_at desc);

-- Seguridad: nadie entra por la API pública; solo el service role.
alter table public.kelo_pvp_matches enable row level security;
-- (Sin políticas a propósito: anon/authenticated no pueden leer ni escribir.)
