-- KELO Library · Secreto HMAC compartido sin copiar claves (orden fundador
-- 2026-12-13: Render se cae, nadie pega claves). Tabla privada de una fila:
-- el secreto lo genera SQL, nunca se muestra. Firmante (motor) y Edge
-- Function lo leen con service role. RLS sin políticas públicas.
create table if not exists public.kelo_library_secret (
  id int primary key check (id = 1),
  secret text not null check (length(secret) >= 32),
  created_at timestamptz not null default now()
);
alter table public.kelo_library_secret enable row level security;
insert into public.kelo_library_secret (id, secret)
values (1, gen_random_uuid()::text || gen_random_uuid()::text)
on conflict (id) do nothing;
