-- KELO Library · Secuencia automática de correos con videos de YouTube.
-- Aditiva: 3 tablas nuevas, no toca library_leads. Aplicar en Supabase
-- (SQL editor) tal cual. RLS activado SIN políticas públicas: solo el
-- servidor (service key) lee/escribe; nadie lista correos desde el navegador.
create table if not exists public.library_sequence_enrollments (
  email text primary key check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  name text default '',
  enrolled_at timestamptz not null default now(),
  source text default ''
);
create table if not exists public.library_sequence_sends (
  email text not null,
  step int not null check (step between 1 and 20),
  status text not null default 'sending' check (status in ('sending','sent','failed')),
  attempts int not null default 1,
  attempted_at timestamptz,
  sent_at timestamptz,
  error text,
  primary key (email, step)
);
create table if not exists public.library_sequence_optouts (
  email text primary key,
  source text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.library_sequence_clicks (
  email text not null,
  kind text not null check (kind in ('video','descarga')),
  step int not null default 0,
  book text not null default '',
  clicks int not null default 1,
  first_clicked_at timestamptz,
  last_clicked_at timestamptz,
  primary key (email, kind, step, book)
);
alter table public.library_sequence_enrollments enable row level security;
alter table public.library_sequence_sends enable row level security;
alter table public.library_sequence_optouts enable row level security;
alter table public.library_sequence_clicks enable row level security;
