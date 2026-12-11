-- BufferMuse: cola persistente de publicaciones (Instagram, Threads,
-- Facebook Page, YouTube). Ejecutar una vez en Supabase (SQL editor).
-- Sin esta tabla BufferMuse funciona con cola en memoria (health lo
-- avisa con queue:"memory") y un reinicio de Render la olvida.
-- No guarda secretos ni tokens: solo video, copy, horario y resultado.
create table if not exists public.kelo_publish_queue (
  id uuid primary key default gen_random_uuid(),
  video_url text,
  video_hash text not null,
  platform text not null check (platform in ('instagram','threads','facebook','youtube')),
  caption text,
  title text,
  description text,
  tags jsonb not null default '[]'::jsonb,
  ai_generated boolean not null default false,
  scheduled_at timestamptz not null,
  status text not null default 'queued'
    check (status in ('queued','publishing','published','failed','cancelled')),
  attempts int not null default 0,
  next_attempt_at timestamptz,
  external_id text,
  permalink text,
  last_error text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Anti-duplicados: el mismo video no se encola dos veces en el mismo
-- canal mientras siga vivo (cancelado/fallido sí puede reintentarse).
create unique index if not exists kelo_publish_queue_dedupe
  on public.kelo_publish_queue (video_hash, platform)
  where status not in ('cancelled','failed');

create index if not exists kelo_publish_queue_due
  on public.kelo_publish_queue (status, scheduled_at);

-- RLS activado y sin políticas: solo la service key del backend accede.
alter table public.kelo_publish_queue enable row level security;
