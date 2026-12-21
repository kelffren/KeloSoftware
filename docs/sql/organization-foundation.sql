create table public.kelo_organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(trim(name)) between 1 and 120),
 status text not null default 'active' check(status in ('active','suspended')),
 created_at timestamptz not null default now()
);
create table public.kelo_memberships (
 org_id uuid not null references public.kelo_organizations(id),
 user_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'active' check(status in ('active','suspended','closed')),
 created_at timestamptz not null default now(),
 primary key(org_id,user_id)
);
create index kelo_memberships_user_idx on public.kelo_memberships(user_id,org_id);
alter table public.kelo_organizations enable row level security;
alter table public.kelo_memberships enable row level security;
revoke all on public.kelo_organizations,public.kelo_memberships from public,anon,authenticated;
grant select on public.kelo_organizations,public.kelo_memberships to authenticated;
create policy kelo_membership_self on public.kelo_memberships for select to authenticated using (user_id=(select auth.uid()) and status='active');
create policy kelo_org_member on public.kelo_organizations for select to authenticated using (status='active' and exists(select 1 from public.kelo_memberships m where m.org_id=kelo_organizations.id and m.user_id=(select auth.uid()) and m.status='active'));
