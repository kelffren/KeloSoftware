-- Additive WhatsApp engine storage. Do not drop or rewrite existing inbox tables.
alter table public.kelo_messages add column if not exists source text;
alter table public.kelo_messages add column if not exists message_type text;
alter table public.kelo_messages add column if not exists delivery_status text;
alter table public.kelo_messages add column if not exists referral jsonb;

create table if not exists public.kelo_signup_sessions (
  id text primary key,
  owner text not null,
  state text not null,
  sealed_token text,
  waba_id text,
  phone_id text,
  detail jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null
);

create table if not exists public.kelo_contacts (
  account text not null,
  phone text not null,
  name text,
  user_id text,
  synced_at timestamptz,
  primary key (account, phone)
);

create table if not exists public.kelo_sync_jobs (
  account text not null,
  sync_type text not null,
  state text not null,
  requested_at timestamptz not null default now(),
  primary key (account, sync_type)
);

alter table public.kelo_signup_sessions enable row level security;
alter table public.kelo_contacts enable row level security;
alter table public.kelo_sync_jobs enable row level security;
revoke all on public.kelo_signup_sessions, public.kelo_contacts, public.kelo_sync_jobs from anon, authenticated;
grant select, insert, update on public.kelo_signup_sessions, public.kelo_contacts, public.kelo_sync_jobs to service_role;
