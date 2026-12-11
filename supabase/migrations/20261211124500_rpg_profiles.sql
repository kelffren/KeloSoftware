-- KELO RPG · perfiles del personaje (Fase 1 del Blueprint Maestro)
-- ============================================================================
-- QUÉ ES: una fila por personaje RPG (inventario, oro, piedras, maestría de
-- las 721 palabras). El backend de Render es la autoridad: valida cofres,
-- forja, tienda y maestría; el cliente solo pinta.
--
-- IMPORTANTE: el RPG funciona SIN esta tabla en modo memoria, pero la API
-- lo declara (persistent:false) y un reinicio del servidor borra perfiles.
-- Aplicar esta migración convierte la persistencia en real.
--
-- PRIVACIDAD: apodo elegido por el jugador y estado del juego. Sin correos,
-- sin IPs. Del token solo se guarda su hash SHA-256, nunca el secreto.
-- RLS activado y SIN políticas públicas: solo el service role del backend.
-- ============================================================================

create table if not exists public.kelo_rpg_profiles (
  id          text primary key,               -- rpg_<hex>, generado por el servidor
  token_hash  text not null,                  -- SHA-256 del secreto del jugador
  profile     jsonb not null,                 -- estado completo del personaje
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.kelo_rpg_profiles is
  'KELO RPG: personaje persistente (inventario, oro, forja, maestría). Solo service role.';

alter table public.kelo_rpg_profiles enable row level security;
-- (Sin políticas a propósito: anon/authenticated no pueden leer ni escribir.)
