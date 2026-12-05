-- Applied through Supabase MCP migration kelo_api_vault; reference for reproducibility.
create table if not exists public.kelo_api_vault (
 id uuid primary key, owner uuid not null references auth.users(id) on delete cascade,
 provider text not null check (provider in ('groq','cloudflare','gemini','sambanova','cohere','nvidia','ibm','horde','other')),
 label text not null check (char_length(label) between 1 and 120),
 sealed text not null check (char_length(sealed) between 20 and 20000),
 model text not null default '', account_ref text not null default '', enabled boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.kelo_api_vault enable row level security;
revoke all on public.kelo_api_vault from public,anon,authenticated,service_role;
grant select,insert,update,delete on public.kelo_api_vault to service_role;
create unique index if not exists kelo_api_vault_active_provider on public.kelo_api_vault(provider) where enabled;
create index if not exists kelo_api_vault_owner on public.kelo_api_vault(owner);
notify pgrst, 'reload schema';
