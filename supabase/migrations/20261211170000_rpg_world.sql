-- KELO World · mapa, guerra de clanes y diplomacia (Fase 5B · Parte 3)
-- ============================================================================
-- QUÉ ES: el mundo compartido persistente — territorios con dueño/vida/
-- producción/daño por clan, tratados y ofertas diplomáticas, saqueos
-- pendientes, honor/bandera blanca/vasallaje por clan y KELO CHRONICLES.
-- El backend de Render es la autoridad: daño, conquista, saqueo (10% de UN
-- recurso, límite semanal), rendición y traiciones se validan en servidor.
--
-- IMPORTANTE: el mundo funciona SIN estas tablas en modo memoria, pero la
-- API lo declara (persistent:false), la UI lo avisa y un reinicio del
-- servidor reinicia mapa/tratados/periódico (JAMÁS el progreso educativo,
-- que vive en el perfil). Aplicar esta migración junto a perfiles
-- (20261211124500), economía (20261211140000) y sociedad (20261211153000)
-- es el paso para persistencia real; el motor src/rpg/world.mjs no cambia.
--
-- RLS activado y SIN políticas públicas: solo el service role del backend.
-- ============================================================================

create table if not exists public.kelo_rpg_territories (
  id              text primary key,            -- t_<x>_<y>, rejilla del mundo
  x               int  not null,
  y               int  not null,
  kind            text not null,               -- capital|mina_rubi|...
  name            text not null,
  owner_clan_id   text references public.kelo_rpg_clans(id),
  capital_of      text references public.kelo_rpg_clans(id), -- inconquistable
  hp              int  not null default 0,
  max_hp          int  not null,
  damage_by_clan  jsonb not null default '{}'::jsonb,  -- daño semanal por clan
  stored          jsonb not null default '{}'::jsonb,  -- producción sin recoger
  last_production_at timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists kelo_rpg_territories_owner
  on public.kelo_rpg_territories (owner_clan_id);

create table if not exists public.kelo_rpg_treaties (
  id              text primary key,
  type            text not null check (type in ('alianza','coalicion','confederacion')),
  a_clan_id       text not null references public.kelo_rpg_clans(id),
  b_clan_id       text not null references public.kelo_rpg_clans(id),
  share_pct       int  not null default 50,    -- reparto pactado (coalición)
  shared_treasury boolean not null default false,
  active          boolean not null default true,
  broken_by       text,
  created_at      timestamptz not null default now(),
  broken_at       timestamptz
);

create table if not exists public.kelo_rpg_world_offers (
  id              text primary key,
  kind            text not null check (kind in ('tratado','rendicion','vasallaje')),
  from_clan_id    text not null references public.kelo_rpg_clans(id),
  to_clan_id      text not null references public.kelo_rpg_clans(id),
  territory_id    text references public.kelo_rpg_territories(id),
  payload         jsonb not null default '{}'::jsonb,
  status          text not null default 'pendiente'
                  check (status in ('pendiente','aceptada','rechazada')),
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null
);

create table if not exists public.kelo_rpg_pending_loot (
  id              text primary key,
  winner_clan_id  text not null references public.kelo_rpg_clans(id),
  from_clan_id    text not null references public.kelo_rpg_clans(id),
  territory_id    text references public.kelo_rpg_territories(id),
  week            int  not null,
  claimed         jsonb,                       -- {resource, amount, at}
  expires_at      timestamptz not null,
  created_at      timestamptz not null default now()
);

create table if not exists public.kelo_rpg_chronicle (
  id              bigint generated always as identity primary key,
  kind            text not null,  -- conquista|rendicion|traicion|tratado|...
  title           text not null,
  text            text not null,
  created_at      timestamptz not null default now()
);
create index if not exists kelo_rpg_chronicle_recent
  on public.kelo_rpg_chronicle (created_at desc);

-- Honor, bandera blanca, vasallaje y preparativos viven en el clan.
alter table public.kelo_rpg_clans
  add column if not exists white_flag_until timestamptz,
  add column if not exists betrayals jsonb not null default '[]'::jsonb,
  add column if not exists vassal_of text references public.kelo_rpg_clans(id),
  add column if not exists vassal_pct numeric not null default 0,
  add column if not exists war_prep jsonb not null default '{}'::jsonb;

comment on table public.kelo_rpg_territories is
  'KELO World: mapa compartido de territorios. Solo service role.';
comment on table public.kelo_rpg_chronicle is
  'KELO CHRONICLES: periódico automático por plantillas. Solo service role.';

alter table public.kelo_rpg_territories enable row level security;
alter table public.kelo_rpg_treaties enable row level security;
alter table public.kelo_rpg_world_offers enable row level security;
alter table public.kelo_rpg_pending_loot enable row level security;
alter table public.kelo_rpg_chronicle enable row level security;
-- (Sin políticas a propósito: anon/authenticated no pueden leer ni escribir.)
