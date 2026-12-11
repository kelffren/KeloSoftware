-- KELO RPG · economía de palabras (Fase 4 · Parte 2 Economy & Mastery)
-- ============================================================================
-- QUÉ ES: tablas del mercado bursátil interno de las 721 palabras (órdenes,
-- operaciones y ledger económico). El inventario de palabras, el árbol y el
-- oro reservado viven dentro del perfil (kelo_rpg_profiles.profile jsonb).
-- El backend de Render es la autoridad: matching, impuestos y producción se
-- validan en servidor; el cliente solo pinta.
--
-- IMPORTANTE: el mercado funciona SIN estas tablas en modo memoria, pero la
-- API lo declara (persistent:false), la UI lo avisa y un reinicio del
-- servidor reinicia órdenes e historial. Aplicar esta migración (junto a
-- 20261211124500_rpg_profiles.sql) es el paso para persistencia real; el
-- cableado load/save del mercado se activa entonces sin tocar el motor.
--
-- ECONOMÍA VIRTUAL: sin conversión a dinero real. El mercado no crea oro ni
-- palabras; el impuesto de venta se quema (sumidero declarado).
-- RLS activado y SIN políticas públicas: solo el service role del backend.
-- ============================================================================

create table if not exists public.kelo_rpg_market_orders (
  id          text primary key,               -- ord_<seq>, generado por el servidor
  profile_id  text not null,                  -- dueño de la orden (rpg_<hex>)
  side        text not null check (side in ('buy', 'sell')),
  rank        int  not null check (rank between 1 and 721),
  price       int  not null check (price > 0),
  qty         int  not null check (qty > 0),
  remaining   int  not null check (remaining >= 0),
  contract    boolean not null default false, -- compra grande = abastecimiento
  status      text not null default 'open'
              check (status in ('open', 'filled', 'cancelled')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists kelo_rpg_market_orders_book
  on public.kelo_rpg_market_orders (rank, side, status, price);
create index if not exists kelo_rpg_market_orders_owner
  on public.kelo_rpg_market_orders (profile_id, status);

create table if not exists public.kelo_rpg_market_trades (
  id            text primary key,             -- tr_<seq>
  rank          int  not null check (rank between 1 and 721),
  price         int  not null check (price > 0),
  qty           int  not null check (qty > 0),
  tax           int  not null default 0,       -- impuesto quemado
  buyer_id      text not null,
  seller_id     text not null,
  buy_order_id  text,
  sell_order_id text,
  created_at    timestamptz not null default now()
);
create index if not exists kelo_rpg_market_trades_word
  on public.kelo_rpg_market_trades (rank, created_at desc);

create table if not exists public.kelo_rpg_econ_ledger (
  id          bigint generated always as identity primary key,
  profile_id  text not null,
  kind        text not null,  -- produccion|orden_compra|orden_venta|compra|venta|arbol|...
  rank        int,
  qty         int,
  price       int,
  tax         int,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists kelo_rpg_econ_ledger_profile
  on public.kelo_rpg_econ_ledger (profile_id, created_at desc);

comment on table public.kelo_rpg_market_orders is
  'KELO RPG economía: libro de órdenes de palabras (respaldadas). Solo service role.';
comment on table public.kelo_rpg_market_trades is
  'KELO RPG economía: operaciones ejecutadas; impuesto quemado. Solo service role.';
comment on table public.kelo_rpg_econ_ledger is
  'KELO RPG economía: registro de cada movimiento económico. Solo service role.';

alter table public.kelo_rpg_market_orders enable row level security;
alter table public.kelo_rpg_market_trades enable row level security;
alter table public.kelo_rpg_econ_ledger enable row level security;
-- (Sin políticas a propósito: anon/authenticated no pueden leer ni escribir.)
