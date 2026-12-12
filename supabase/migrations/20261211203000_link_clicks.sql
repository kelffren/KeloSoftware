-- KELO Acortador: conteo de clics de /libro y /100 (orden del fundador 2026-12-11).
-- Aplicar en Supabase (SQL editor o CLI). Sin datos personales: enlace, ref
-- corto opcional, host del referrer y fecha. Sin políticas públicas: solo el
-- servidor (service key) inserta y lee; el conteo se ve en el CRM vía
-- GET /api/links/clicks. Si no se aplica, el redirect sigue y no se cuenta.
create table if not exists public.link_clicks (
  id uuid primary key default gen_random_uuid(),
  link text not null check (link in ('libro', '100')),
  ref text not null default '' check (char_length(ref) <= 32),
  ref_host text not null default '' check (char_length(ref_host) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists link_clicks_link_created_idx
  on public.link_clicks (link, created_at desc);
alter table public.link_clicks enable row level security;
