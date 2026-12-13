-- KELO Library · Rastreador de aperturas de la secuencia de correos.
-- Aditiva: tabla nueva + columna pixel en sends. Aplicar en Supabase
-- (SQL editor) tal cual. RLS sin políticas públicas: solo el servidor.
-- pixel=true marca envíos que llevaron píxel (el paso 1 salió sin él),
-- para que el % de apertura se calcule solo sobre esos envíos.
create table if not exists public.library_sequence_opens (
  email text not null,
  step int not null check (step between 1 and 20),
  opens int not null default 1,
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  primary key (email, step)
);
alter table public.library_sequence_opens enable row level security;
alter table public.library_sequence_sends
  add column if not exists pixel boolean not null default false;
