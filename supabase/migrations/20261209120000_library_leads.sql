-- KELO Library Fase 1: contactos de captación editorial.
-- Aplicar en Supabase (SQL editor o CLI) para activar el registro real desde la landing.
create table if not exists public.library_leads (
  id uuid primary key,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  book text not null,
  platform text default '',
  campaign text default '',
  video_id text default '',
  utm jsonb default '{}'::jsonb,
  marketing_consent boolean default false,
  consent_at timestamptz,
  consent_version text default '',
  email_status text default 'pending_provider',
  whatsapp_click_at timestamptz,
  downloaded_at timestamptz,
  created_at timestamptz default now(),
  unique (email, book)
);
alter table public.library_leads enable row level security;
-- Inserción pública (clave publishable) sin lectura: nadie puede listar contactos desde el navegador.
drop policy if exists "library_leads_insert_public" on public.library_leads;
create policy "library_leads_insert_public" on public.library_leads
  for insert to anon, authenticated with check (true);
