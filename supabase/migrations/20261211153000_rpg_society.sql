-- KELO RPG · sociedad: clanes, reliquias y realeza (Fase 5A · Partes 1+2+3)
-- ===========================================================================
-- QUÉ ES: tablas de clanes (capital, tesoro, reliquias, edificios, chat,
-- historial), miembros con rangos/aportaciones y temporadas de realeza.
-- El clanId, piedras preciosas, aportaciones y puntos de nobleza del
-- jugador viven dentro del perfil (kelo_rpg_profiles.profile jsonb).
-- El backend de Render es la autoridad: poder del clan (maestría +
-- reliquias), donaciones y títulos se validan en servidor.
--
-- IMPORTANTE: la sociedad funciona SIN estas tablas en modo memoria, pero
-- la API lo declara (persistent:false), la UI lo avisa y un reinicio del
-- servidor reinicia clanes/chat/temporada. Aplicar esta migración (junto a
-- 20261211124500_rpg_profiles.sql y 20261211140000_rpg_economy.sql) es el
-- paso para persistencia real; el cableado load/save se activa entonces
-- sin tocar el motor (src/rpg/society.mjs).
--
-- GANCHOS 5B KELO World: capital protegida, honor, historial público de
-- traiciones y tesoro (saqueable al 10% de UN recurso en guerra) ya tienen
-- columnas; territorios/guerra se añaden en su fase sin reconstruir esto.
-- RLS activado y SIN políticas públicas: solo el service role del backend.
-- ===========================================================================

create table if not exists public.kelo_rpg_clans (
  id            text primary key,               -- clan_<seq>_<rand>, servidor
  name          text not null,
  tag           text not null,
  emblem        text not null default '🦁',
  leader_id     text not null,                  -- profile_id del líder
  invite_code   text not null,
  level         int  not null default 1 check (level >= 1),
  dissolved     boolean not null default false,
  honor         int  not null default 0,        -- honor militar (5B)
  capital       jsonb not null default '{"protected":true}'::jsonb,
  treasury      jsonb not null default '{"gold":0,"gems":{},"words":{}}'::jsonb,
  level_progress jsonb not null default '{"units":0,"ranks":{},"hardUnits":0}'::jsonb,
  relics        jsonb not null default '{}'::jsonb,  -- 5 reliquias × 3 caminos
  buildings     jsonb not null default '{}'::jsonb,  -- id -> {level, activeUntil}
  territories   jsonb not null default '[]'::jsonb,  -- mapa 5B
  war           jsonb not null default '{}'::jsonb,  -- victorias/saqueo 5B
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists kelo_rpg_clans_name_live
  on public.kelo_rpg_clans (lower(name)) where not dissolved;
create unique index if not exists kelo_rpg_clans_tag_live
  on public.kelo_rpg_clans (tag) where not dissolved;
create index if not exists kelo_rpg_clans_invite
  on public.kelo_rpg_clans (invite_code) where not dissolved;

create table if not exists public.kelo_rpg_clan_members (
  clan_id       text not null references public.kelo_rpg_clans(id),
  profile_id    text not null,
  rank          text not null default 'recluta'
                check (rank in ('recluta','soldado','capitan','general','comandante')),
  manual_rank   text,
  contributions jsonb not null default '{"gems":0,"words":0,"gold":0,"expeditions":0}'::jsonb,
  mastery_snapshot numeric not null default 0,
  joined_at     timestamptz not null default now(),
  primary key (clan_id, profile_id)
);
create index if not exists kelo_rpg_clan_members_profile
  on public.kelo_rpg_clan_members (profile_id);

create table if not exists public.kelo_rpg_clan_chat (
  id          bigint generated always as identity primary key,
  clan_id     text not null references public.kelo_rpg_clans(id),
  profile_id  text not null,
  name        text not null,
  text        text not null check (char_length(text) <= 240),
  created_at  timestamptz not null default now()
);
create index if not exists kelo_rpg_clan_chat_clan
  on public.kelo_rpg_clan_chat (clan_id, created_at desc);

create table if not exists public.kelo_rpg_clan_history (
  id          bigint generated always as identity primary key,
  clan_id     text not null references public.kelo_rpg_clans(id),
  kind        text not null,  -- fundacion|ingreso|reliquia|edificio|traicion(5B)|...
  text        text not null,
  public      boolean not null default true,  -- traiciones: historial público
  created_at  timestamptz not null default now()
);
create index if not exists kelo_rpg_clan_history_clan
  on public.kelo_rpg_clan_history (clan_id, created_at desc);

create table if not exists public.kelo_rpg_royalty_seasons (
  season      int  not null,                  -- floor(epoch / seasonDays)
  profile_id  text not null,
  points      int  not null default 0,        -- intransferibles, reinician
  title       text,
  updated_at  timestamptz not null default now(),
  primary key (season, profile_id)
);
create index if not exists kelo_rpg_royalty_season_points
  on public.kelo_rpg_royalty_seasons (season, points desc);

comment on table public.kelo_rpg_clans is
  'KELO RPG sociedad: clanes, tesoro, reliquias y edificios. Solo service role.';
comment on table public.kelo_rpg_clan_members is
  'KELO RPG sociedad: miembros, rangos militares y aportaciones. Solo service role.';
comment on table public.kelo_rpg_royalty_seasons is
  'KELO RPG realeza: puntos de nobleza por temporada. Solo service role.';

alter table public.kelo_rpg_clans enable row level security;
alter table public.kelo_rpg_clan_members enable row level security;
alter table public.kelo_rpg_clan_chat enable row level security;
alter table public.kelo_rpg_clan_history enable row level security;
alter table public.kelo_rpg_royalty_seasons enable row level security;
-- (Sin políticas a propósito: anon/authenticated no pueden leer ni escribir.)
