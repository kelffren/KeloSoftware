create table public.kelo_accounts(id text primary key,label text not null,token text not null);
create table public.kelo_messages(account text not null references public.kelo_accounts(id),id text not null,peer text not null,body text,direction text not null check(direction in ('in','out')),ts bigint not null,primary key(account,id));
create index kelo_messages_peer on public.kelo_messages(account,peer,ts desc);
alter table public.kelo_accounts enable row level security;
alter table public.kelo_messages enable row level security;
revoke all on public.kelo_accounts,public.kelo_messages from anon,authenticated;
grant select,insert,update on public.kelo_accounts,public.kelo_messages to service_role;