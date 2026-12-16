-- KELO Library · Recordatorio clase en vivo cada 3 días (orden fundador 2026-12-16).
-- Aditiva: 1 tabla nueva, no toca library_leads ni la secuencia de videos.
-- Idempotencia por lead+ciclo (cycle_date = día ancla del ciclo, cada 3 días
-- desde 2026-12-16). RLS activado SIN políticas públicas: solo el servidor
-- (service key) lee/escribe; nadie lista correos desde el navegador.
create table if not exists public.library_live_reminder_sends (
  email text not null,
  cycle_date date not null,
  variant int not null default 1 check (variant between 1 and 12),
  status text not null default 'sending' check (status in ('sending','sent','failed')),
  attempts int not null default 1,
  attempted_at timestamptz,
  sent_at timestamptz,
  error text,
  primary key (email, cycle_date)
);
alter table public.library_live_reminder_sends enable row level security;
