-- KELO Connect. Authority is Postgres: authenticated has no table writes.
-- Private rooms are readable only by members. Triggers never abort CRM or team writes.
create table public.kelo_connect_rooms (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dm','group','channel')),
  visibility text not null default 'private' check (visibility in ('private','public')),
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  image_path text,
  slug text unique,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create table public.kelo_connect_acl (
  room_id uuid primary key references public.kelo_connect_rooms on delete cascade,
  read_role text not null default 'member' check (read_role in ('member','admin')),
  post_role text not null default 'member' check (post_role in ('member','moderator','admin')),
  join_policy text not null default 'auto' check (join_policy in ('auto','open','invite','admin'))
);
create table public.kelo_connect_members (
  room_id uuid not null references public.kelo_connect_rooms on delete cascade,
  user_id uuid not null,
  role text not null default 'member' check (role in ('owner','admin','moderator','member')),
  joined_at timestamptz not null default now(),
  muted boolean not null default false,
  last_read_id bigint,
  primary key (room_id, user_id)
);
create index kelo_connect_members_user on public.kelo_connect_members(user_id);
create table public.kelo_connect_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.kelo_connect_rooms on delete cascade,
  author_id uuid not null,
  body text not null default '' check (char_length(body) <= 4000),
  reply_to bigint,
  client_id uuid,
  edited_at timestamptz,
  deleted_at timestamptz,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
create index kelo_connect_messages_room on public.kelo_connect_messages(room_id, id desc);
create unique index kelo_connect_messages_client on public.kelo_connect_messages(room_id, client_id) where client_id is not null;
create table public.kelo_connect_reactions (
  message_id bigint not null references public.kelo_connect_messages on delete cascade,
  user_id uuid not null,
  emoji text not null check (emoji in ('👍','❤️','🔥','✅','🎉','👀')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
create table public.kelo_connect_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id bigint not null references public.kelo_connect_messages on delete cascade,
  room_id uuid not null,
  owner_id uuid not null,
  storage_path text not null,
  file_name text not null check (char_length(file_name) between 1 and 120),
  mime text not null,
  bytes integer not null check (bytes > 0 and bytes <= 10485760),
  created_at timestamptz not null default now()
);
create index kelo_connect_attachments_message on public.kelo_connect_attachments(message_id);
create table public.kelo_connect_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dm','group')),
  from_user uuid not null,
  to_user uuid not null,
  room_id uuid,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (from_user <> to_user)
);
create unique index kelo_connect_request_pending on public.kelo_connect_requests(from_user, to_user, kind, coalesce(room_id, '00000000-0000-0000-0000-000000000000'::uuid)) where status='pending';
create index kelo_connect_request_inbox on public.kelo_connect_requests(to_user, created_at desc) where status='pending';
create table public.kelo_connect_dm (
  user_lo uuid not null,
  user_hi uuid not null,
  room_id uuid not null unique references public.kelo_connect_rooms on delete cascade,
  primary key (user_lo, user_hi),
  check (user_lo < user_hi)
);
create table public.kelo_connect_blocks (
  blocker uuid not null,
  blocked uuid not null,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create table public.kelo_connect_profiles (
  user_id uuid primary key,
  display_name text not null default '',
  staff_kind text not null default 'seller' check (staff_kind in ('admin','seller')),
  bio text not null default '' check (char_length(bio) <= 280),
  status_text text not null default '' check (char_length(status_text) <= 80),
  avatar_path text,
  stats_visible boolean not null default false,
  showcase uuid[] not null default '{}' check (cardinality(showcase) <= 6),
  updated_at timestamptz not null default now()
);
create table public.kelo_connect_presence (
  user_id uuid primary key,
  state text not null default 'offline' check (state in ('online','away','offline')),
  last_seen timestamptz not null default now()
);
create table public.kelo_connect_typing (
  room_id uuid not null references public.kelo_connect_rooms on delete cascade,
  user_id uuid not null,
  until timestamptz not null,
  primary key (room_id, user_id)
);
create table public.kelo_connect_notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  kind text not null,
  room_id uuid,
  message_id bigint,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index kelo_connect_notifications_user on public.kelo_connect_notifications(user_id, id desc);
create table public.kelo_connect_audit (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  room_id uuid,
  target uuid,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index kelo_connect_audit_time on public.kelo_connect_audit(id desc);

create function public.kelo_connect_is_staff() returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and (
    coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true', false)
    or exists(select 1 from public.kelo_team t where t.user_id=auth.uid() and t.active)
  );
$$;
create function public.kelo_connect_can_read(p_room uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select public.kelo_connect_is_staff() and exists(
    select 1 from public.kelo_connect_members m where m.room_id=p_room and m.user_id=auth.uid()
  );
$$;
create function public.kelo_connect_name(p_user uuid) returns text
language sql stable security definer set search_path='' as $$
  select coalesce(
    nullif((select display_name from public.kelo_team where user_id=p_user and active), ''),
    nullif((select display_name from public.kelo_connect_profiles where user_id=p_user), ''),
    'KELO'
  );
$$;
create function public.kelo_connect_can_read_object(p_name text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare room uuid;
begin
  if auth.uid() is null or not public.kelo_connect_is_staff() or p_name is null then return false; end if;
  if p_name like 'avatars/%' then return true; end if;
  if split_part(p_name,'/',1)='rooms' then
    begin room:=split_part(p_name,'/',2)::uuid; exception when others then return false; end;
    return public.kelo_connect_can_read(room) or exists(select 1 from public.kelo_connect_rooms r where r.id=room and r.visibility='public' and r.archived_at is null);
  end if;
  begin room:=split_part(p_name,'/',1)::uuid; exception when others then return false; end;
  return public.kelo_connect_can_read(room);
end $$;
create function public.kelo_connect_can_write_object(p_name text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); room uuid; owner uuid;
begin
  if uid is null or p_name is null or not public.kelo_connect_is_staff() then return false; end if;
  if p_name like 'avatars/'||uid::text||'/%' then return true; end if;
  if split_part(p_name,'/',1)='rooms' then
    begin room:=split_part(p_name,'/',2)::uuid; owner:=split_part(p_name,'/',3)::uuid; exception when others then return false; end;
    return owner=uid and exists(select 1 from public.kelo_connect_members m where m.room_id=room and m.user_id=uid and m.role in ('owner','admin'));
  end if;
  begin room:=split_part(p_name,'/',1)::uuid; owner:=split_part(p_name,'/',2)::uuid; exception when others then return false; end;
  return owner=uid and public.kelo_connect_can_read(room);
end $$;

insert into public.kelo_connect_rooms(kind,visibility,name,description,slug,created_by) values
('channel','public','General','Canal de toda la empresa.','general','00000000-0000-0000-0000-000000000000'),
('channel','public','Ventas','Conversación del equipo comercial.','ventas','00000000-0000-0000-0000-000000000000'),
('channel','public','Anuncios oficiales','Solo administración puede publicar.','anuncios','00000000-0000-0000-0000-000000000000'),
('channel','public','Soporte','Ayuda operativa interna.','soporte','00000000-0000-0000-0000-000000000000'),
('channel','public','Formación','Material y práctica del equipo.','formacion','00000000-0000-0000-0000-000000000000'),
('channel','public','Logros y reconocimientos','Hechos comerciales verificados.','logros','00000000-0000-0000-0000-000000000000'),
('channel','public','Estrategias comerciales','Táctica del equipo.','estrategias','00000000-0000-0000-0000-000000000000'),
('channel','private','Administración privada','Canal interno de administración.','administracion','00000000-0000-0000-0000-000000000000');
insert into public.kelo_connect_acl(room_id,read_role,post_role,join_policy)
select id, case when slug='administracion' then 'admin' else 'member' end,
  case when slug in ('anuncios','logros','administracion') then 'admin' else 'member' end,
  case when slug='administracion' then 'admin' else 'auto' end
from public.kelo_connect_rooms where kind='channel';

create function public.kelo_connect_emit(p_slug text, p_author uuid, p_body text) returns void
language plpgsql security definer set search_path='' as $$
declare rid uuid;
begin
  select id into rid from public.kelo_connect_rooms where slug=p_slug and kind='channel' and archived_at is null;
  if rid is null or coalesce(length(trim(p_body)),0)=0 then return; end if;
  insert into public.kelo_connect_messages(room_id, author_id, body)
  values (rid, coalesce(p_author,'00000000-0000-0000-0000-000000000000'::uuid), left(trim(p_body),4000));
end $$;
create function public.kelo_connect_on_crm_event() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  begin
    if new.kind='profile' and coalesce(new.data->>'stage','')='won' and coalesce(new.data->>'previous_stage','') is distinct from 'won' then
      perform public.kelo_connect_emit('ventas', new.actor, 'Venta cerrada · oportunidad '||left(coalesce(new.opportunity_id::text,''),8));
      perform public.kelo_connect_emit('logros', new.actor, 'Venta cerrada · oportunidad '||left(coalesce(new.opportunity_id::text,''),8));
    end if;
  exception when others then
    raise warning 'kelo_connect crm event: %', sqlerrm;
  end;
  return new;
end $$;
create function public.kelo_connect_on_team() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  begin
    if tg_op='INSERT' and new.active is true then
      perform public.kelo_connect_emit('general', new.user_id, 'Nuevo vendedor incorporado · '||left(coalesce(new.display_name,'Nuevo vendedor'),80));
    end if;
  exception when others then
    raise warning 'kelo_connect team event: %', sqlerrm;
  end;
  return new;
end $$;
do $$ begin
  if to_regclass('public.kelo_crm_events') is not null then
    execute 'drop trigger if exists kelo_connect_crm_event on public.kelo_crm_events';
    execute 'create trigger kelo_connect_crm_event after insert on public.kelo_crm_events for each row execute function public.kelo_connect_on_crm_event()';
  end if;
  if to_regclass('public.kelo_team') is not null then
    execute 'drop trigger if exists kelo_connect_team_event on public.kelo_team';
    execute 'create trigger kelo_connect_team_event after insert on public.kelo_team for each row execute function public.kelo_connect_on_team()';
  end if;
end $$;

create function public.kelo_connect_notify(p_user uuid, p_kind text, p_room uuid, p_message bigint, p_body text) returns void
language sql security definer set search_path='' as $$
  insert into public.kelo_connect_notifications(user_id, kind, room_id, message_id, body)
  select p_user, p_kind, p_room, p_message, left(p_body, 240)
  where p_user is not null and not exists (
    select 1 from public.kelo_connect_members m
    where m.room_id=p_room and m.user_id=p_user and m.muted and p_kind in ('message','mention')
  );
$$;
create function public.kelo_connect_audit(p_actor uuid, p_action text, p_room uuid, p_target uuid, p_data jsonb) returns void
language sql security definer set search_path='' as $$
  insert into public.kelo_connect_audit(actor, action, room_id, target, data) values (p_actor, p_action, p_room, p_target, coalesce(p_data,'{}'::jsonb));
$$;
create function public.kelo_connect_ensure(p_uid uuid, p_admin boolean) returns void
language plpgsql security definer set search_path='' as $$
declare person text;
begin
  select display_name into person from public.kelo_team where user_id=p_uid and active;
  if person is null and not p_admin then raise exception 'Acceso denegado'; end if;
  insert into public.kelo_connect_profiles(user_id, display_name, staff_kind)
  values (p_uid, coalesce(person, 'Administración'), case when p_admin then 'admin' else 'seller' end)
  on conflict (user_id) do update set
    display_name=coalesce(nullif(excluded.display_name,''), public.kelo_connect_profiles.display_name),
    staff_kind=excluded.staff_kind,
    updated_at=now();
  insert into public.kelo_connect_members(room_id, user_id, role)
  select r.id, p_uid, case when p_admin and a.read_role='admin' then 'admin' else 'member' end
  from public.kelo_connect_rooms r join public.kelo_connect_acl a on a.room_id=r.id
  where r.kind='channel' and r.archived_at is null and a.join_policy='auto' and (a.read_role='member' or p_admin)
  on conflict do nothing;
  if p_admin then
    insert into public.kelo_connect_members(room_id, user_id, role)
    select r.id, p_uid, 'admin' from public.kelo_connect_rooms r join public.kelo_connect_acl a on a.room_id=r.id
    where r.kind='channel' and a.join_policy='admin' and r.archived_at is null
    on conflict (room_id, user_id) do update set role='admin';
  end if;
end $$;

create function public.kelo_connect(p_action text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  uid uuid:=auth.uid();
  is_admin boolean:=coalesce(auth.jwt()->'app_metadata'->>'kelo_admin'='true', false);
  actor text; room uuid; other uuid; mid bigint; req public.kelo_connect_requests;
  mem public.kelo_connect_members; target public.kelo_connect_members; msg public.kelo_connect_messages;
  rpublic public.kelo_connect_rooms; safe text; folder text; file_mime text; file_bytes int; text_body text; mark text;
  lo uuid; hi uuid; existing uuid; q text; before_id bigint; won int; open_count int; visible boolean;
begin
  if uid is null then raise exception 'Acceso denegado'; end if;
  perform public.kelo_connect_ensure(uid, is_admin);
  actor:=public.kelo_connect_name(uid);
  if p_action='presence' then
    if coalesce(p_data->>'state','') not in ('online','away','offline') then raise exception 'Estado inválido'; end if;
    insert into public.kelo_connect_presence(user_id, state, last_seen) values (uid, p_data->>'state', now())
    on conflict (user_id) do update set state=excluded.state, last_seen=excluded.last_seen;
    return jsonb_build_object('ok', true);
  elsif p_action='home' then
    q:=left(coalesce(p_data->>'q',''), 40);
    return jsonb_build_object(
      'me', jsonb_build_object('id', uid, 'name', actor, 'admin', is_admin,
        'bio', (select bio from public.kelo_connect_profiles where user_id=uid),
        'status_text', (select status_text from public.kelo_connect_profiles where user_id=uid),
        'stats_visible', (select stats_visible from public.kelo_connect_profiles where user_id=uid),
        'presence', coalesce((select state from public.kelo_connect_presence where user_id=uid),'offline')),
      'rooms', coalesce((select jsonb_agg(item order by (item->>'kind'), (item->>'name')) from (
        select jsonb_build_object(
          'id', r.id, 'kind', r.kind, 'name', case when r.kind='dm' then public.kelo_connect_name((select d.user_id from public.kelo_connect_members d where d.room_id=r.id and d.user_id<>uid limit 1)) else r.name end,
          'slug', r.slug, 'visibility', r.visibility, 'muted', m.muted, 'role', m.role,
          'dm_user', (select d.user_id from public.kelo_connect_members d where d.room_id=r.id and d.user_id<>uid limit 1),
          'unread', (select count(*) from public.kelo_connect_messages x where x.room_id=r.id and x.deleted_at is null and x.author_id<>uid and (m.last_read_id is null or x.id>m.last_read_id)),
          'last_body', (select case when x.deleted_at is null then left(x.body,140) else '' end from public.kelo_connect_messages x where x.room_id=r.id order by x.id desc limit 1),
          'last_at', (select x.created_at from public.kelo_connect_messages x where x.room_id=r.id order by x.id desc limit 1)
        ) item
        from public.kelo_connect_members m join public.kelo_connect_rooms r on r.id=m.room_id
        where m.user_id=uid and r.archived_at is null) s), '[]'::jsonb),
      'people', coalesce((select jsonb_agg(item order by item->>'name') from (
        select jsonb_build_object('id', person.user_id, 'name', public.kelo_connect_name(person.user_id),
          'presence', coalesce(z.state,'offline'), 'last_seen', z.last_seen, 'kind', coalesce(pr.staff_kind, 'seller')) item
        from (
          select user_id from public.kelo_team where active
          union
          select user_id from public.kelo_connect_profiles where staff_kind='admin'
        ) person
        left join public.kelo_connect_profiles pr on pr.user_id=person.user_id
        left join public.kelo_connect_presence z on z.user_id=person.user_id
        where person.user_id<>uid
          and not exists(select 1 from public.kelo_connect_blocks b where b.blocker=uid and b.blocked=person.user_id)
          and (q='' or public.kelo_connect_name(person.user_id) ilike '%'||replace(replace(q,'%','\%'),'_','\_')||'%' escape '\')
      ) s), '[]'::jsonb),
      'discover', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'description', r.description, 'visibility', r.visibility) order by r.name)
        from public.kelo_connect_rooms r where r.kind='group' and r.visibility='public' and r.archived_at is null
          and not exists(select 1 from public.kelo_connect_members m where m.room_id=r.id and m.user_id=uid)), '[]'::jsonb),
      'incoming', coalesce((select jsonb_agg(jsonb_build_object('id', rq.id, 'kind', rq.kind, 'from', rq.from_user, 'name', public.kelo_connect_name(rq.from_user), 'room', rq.room_id, 'room_name', (select name from public.kelo_connect_rooms where id=rq.room_id)) order by rq.created_at)
        from public.kelo_connect_requests rq where rq.to_user=uid and rq.status='pending'), '[]'::jsonb),
      'outgoing', coalesce((select jsonb_agg(jsonb_build_object('id', rq.id, 'kind', rq.kind, 'to', rq.to_user, 'name', public.kelo_connect_name(rq.to_user), 'room', rq.room_id) order by rq.created_at)
        from public.kelo_connect_requests rq where rq.from_user=uid and rq.status='pending'), '[]'::jsonb),
      'notifications', coalesce((select jsonb_agg(item) from (
        select jsonb_build_object('id', n.id, 'kind', n.kind, 'body', n.body, 'room', n.room_id, 'message', n.message_id, 'read', n.read_at is not null, 'created_at', n.created_at) item
        from public.kelo_connect_notifications n where n.user_id=uid order by n.id desc limit 30) s), '[]'::jsonb),
      'blocks', coalesce((select jsonb_agg(jsonb_build_object('id', b.blocked, 'name', public.kelo_connect_name(b.blocked)) order by b.created_at)
        from public.kelo_connect_blocks b where b.blocker=uid), '[]'::jsonb)
    );
  elsif p_action='thread' then
    room:=(p_data->>'room')::uuid;
    if not public.kelo_connect_can_read(room) then raise exception 'Conversación no disponible'; end if;
    before_id:=nullif(p_data->>'before','')::bigint;
    return jsonb_build_object(
      'room', (select jsonb_build_object('id', r.id, 'kind', r.kind, 'name', case when r.kind='dm' then public.kelo_connect_name((select user_id from public.kelo_connect_members where room_id=r.id and user_id<>uid limit 1)) else r.name end,
        'description', r.description, 'visibility', r.visibility, 'slug', r.slug, 'image_path', r.image_path,
        'role', m.role, 'muted', m.muted, 'last_read_id', m.last_read_id)
        from public.kelo_connect_rooms r join public.kelo_connect_members m on m.room_id=r.id and m.user_id=uid where r.id=room),
      'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', public.kelo_connect_name(m.user_id), 'role', m.role, 'presence', coalesce(p.state,'offline'), 'last_read_id', m.last_read_id) order by m.role, public.kelo_connect_name(m.user_id))
        from public.kelo_connect_members m left join public.kelo_connect_presence p on p.user_id=m.user_id where m.room_id=room), '[]'::jsonb),
      'typing', coalesce((select jsonb_agg(jsonb_build_object('id', t.user_id, 'name', public.kelo_connect_name(t.user_id)))
        from public.kelo_connect_typing t where t.room_id=room and t.user_id<>uid and t.until>now()), '[]'::jsonb),
      'messages', coalesce((select jsonb_agg(item order by (item->>'id')::bigint) from (
        select jsonb_build_object(
          'id', x.id, 'author', x.author_id, 'name', public.kelo_connect_name(x.author_id),
          'body', case when x.deleted_at is null then x.body else '' end,
          'created_at', x.created_at, 'edited_at', x.edited_at, 'deleted_at', x.deleted_at, 'pinned', x.pinned and x.deleted_at is null,
          'reply', (select jsonb_build_object('id', p.id, 'name', public.kelo_connect_name(p.author_id), 'body', case when p.deleted_at is null then left(p.body,180) else '' end)
            from public.kelo_connect_messages p where p.id=x.reply_to and p.room_id=x.room_id),
          'reactions', coalesce((select jsonb_agg(jsonb_build_object('emoji', e.emoji, 'count', e.n, 'mine', e.mine)) from (
            select r.emoji, count(*) n, bool_or(r.user_id=uid) mine from public.kelo_connect_reactions r where r.message_id=x.id group by r.emoji) e), '[]'::jsonb),
          'attachments', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.file_name, 'mime', a.mime, 'bytes', a.bytes, 'path', a.storage_path))
            from public.kelo_connect_attachments a where a.message_id=x.id), '[]'::jsonb)
        ) item
        from public.kelo_connect_messages x
        where x.room_id=room and (before_id is null or x.id<before_id)
        order by x.id desc limit 80) s), '[]'::jsonb)
    );
  elsif p_action='search' then
    room:=(p_data->>'room')::uuid;
    q:=trim(coalesce(p_data->>'q',''));
    if not public.kelo_connect_can_read(room) then raise exception 'Conversación no disponible'; end if;
    if char_length(q) not between 2 and 80 then raise exception 'Búsqueda inválida'; end if;
    return jsonb_build_object('messages', coalesce((select jsonb_agg(item) from (
      select jsonb_build_object('id', x.id, 'name', public.kelo_connect_name(x.author_id), 'body', left(x.body,240), 'created_at', x.created_at) item
      from public.kelo_connect_messages x
      where x.room_id=room and x.deleted_at is null and x.body ilike '%'||replace(replace(q,'%','\%'),'_','\_')||'%' escape '\'
      order by x.id desc limit 30) s), '[]'::jsonb));
  elsif p_action='send' then
    room:=(p_data->>'room')::uuid;
    text_body:=trim(coalesce(p_data->>'body',''));
    if not exists(select 1 from public.kelo_connect_members m join public.kelo_connect_acl a on a.room_id=m.room_id
      where m.room_id=room and m.user_id=uid and (is_admin or a.post_role='member' or (a.post_role='moderator' and m.role in ('moderator','admin','owner')) or (a.post_role='admin' and m.role in ('admin','owner'))))
      then raise exception 'No puedes publicar aquí'; end if;
    if exists(select 1 from public.kelo_connect_rooms r where r.id=room and r.kind='dm') and exists(
      select 1 from public.kelo_connect_members o where o.room_id=room and o.user_id<>uid and exists(
        select 1 from public.kelo_connect_blocks b where (b.blocker,b.blocked) in ((uid,o.user_id),(o.user_id,uid))))
      then raise exception 'No se puede contactar a este usuario'; end if;
    if char_length(text_body) not between 1 and 4000 then raise exception 'Mensaje inválido'; end if;
    if nullif(p_data->>'reply_to','') is not null and not exists(select 1 from public.kelo_connect_messages where id=(p_data->>'reply_to')::bigint and room_id=room) then raise exception 'La respuesta no pertenece a esta conversación'; end if;
    if nullif(p_data->>'client_id','') is not null then
      select id into mid from public.kelo_connect_messages where room_id=room and client_id=(p_data->>'client_id')::uuid;
      if mid is not null then return jsonb_build_object('ok', true, 'id', mid, 'duplicate', true); end if;
    end if;
    insert into public.kelo_connect_messages(room_id, author_id, body, reply_to, client_id)
    values (room, uid, text_body, nullif(p_data->>'reply_to','')::bigint, nullif(p_data->>'client_id','')::uuid) returning id into mid;
    if p_data ? 'attachment' then
      folder:=room::text||'/'||uid::text||'/';
      if coalesce(p_data#>>'{attachment,path}','') not like folder||'%' then raise exception 'Archivo no autorizado'; end if;
      if coalesce(p_data#>>'{attachment,mime}','') not in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') then raise exception 'Tipo de archivo no permitido'; end if;
      file_bytes:=(p_data#>>'{attachment,bytes}')::int;
      if file_bytes is null or file_bytes<1 or file_bytes>10485760 then raise exception 'Tamaño de archivo no permitido'; end if;
      insert into public.kelo_connect_attachments(message_id, room_id, owner_id, storage_path, file_name, mime, bytes)
      values (mid, room, uid, p_data#>>'{attachment,path}', left(coalesce(nullif(p_data#>>'{attachment,name}',''),'archivo'),120), p_data#>>'{attachment,mime}', file_bytes);
    end if;
    if exists(select 1 from public.kelo_connect_rooms where id=room and kind='dm') then
      perform public.kelo_connect_notify(o.user_id, 'message', room, mid, actor||': '||left(text_body,180)) from public.kelo_connect_members o where o.room_id=room and o.user_id<>uid;
    end if;
    if text_body ~* '@(todos|canal)([^[:alnum:]_]|$)' then
      perform public.kelo_connect_notify(o.user_id, 'mention', room, mid, actor||' mencionó a todos') from public.kelo_connect_members o where o.room_id=room and o.user_id<>uid;
    else
      perform public.kelo_connect_notify(o.user_id, 'mention', room, mid, actor||' te mencionó')
      from public.kelo_connect_members o where o.room_id=room and o.user_id<>uid and position(lower('@'||public.kelo_connect_name(o.user_id)) in lower(text_body))>0;
    end if;
    return jsonb_build_object('ok', true, 'id', mid);
  elsif p_action='edit' then
    select * into msg from public.kelo_connect_messages where id=(p_data->>'message')::bigint;
    if msg.id is null or msg.author_id<>uid or msg.deleted_at is not null or not public.kelo_connect_can_read(msg.room_id) then raise exception 'No puedes editar este mensaje'; end if;
    text_body:=trim(coalesce(p_data->>'body',''));
    if char_length(text_body) not between 1 and 4000 then raise exception 'Mensaje inválido'; end if;
    update public.kelo_connect_messages set body=text_body, edited_at=now() where id=msg.id;
    return '{"ok":true}'::jsonb;
  elsif p_action='delete' then
    select * into msg from public.kelo_connect_messages where id=(p_data->>'message')::bigint;
    if msg.id is null or not public.kelo_connect_can_read(msg.room_id) then raise exception 'Mensaje no disponible'; end if;
    select * into mem from public.kelo_connect_members where room_id=msg.room_id and user_id=uid;
    if msg.author_id<>uid and coalesce(mem.role, '') not in ('owner','admin','moderator') and not is_admin then raise exception 'No puedes eliminar este mensaje'; end if;
    update public.kelo_connect_messages set deleted_at=now(), body='', pinned=false where id=msg.id and deleted_at is null;
    perform public.kelo_connect_audit(uid, 'delete', msg.room_id, msg.author_id, jsonb_build_object('message', msg.id));
    return '{"ok":true}'::jsonb;
  elsif p_action='react' then
    mark:=p_data->>'emoji';
    select * into msg from public.kelo_connect_messages where id=(p_data->>'message')::bigint and deleted_at is null;
    if msg.id is null or not public.kelo_connect_can_read(msg.room_id) then raise exception 'Mensaje no disponible'; end if;
    if mark not in ('👍','❤️','🔥','✅','🎉','👀') then raise exception 'Reacción no permitida'; end if;
    delete from public.kelo_connect_reactions where message_id=msg.id and user_id=uid and emoji=mark;
    if not found then insert into public.kelo_connect_reactions(message_id, user_id, emoji) values (msg.id, uid, mark); end if;
    return '{"ok":true}'::jsonb;
  elsif p_action='read' then
    room:=(p_data->>'room')::uuid;
    mid:=(p_data->>'message')::bigint;
    if not exists(select 1 from public.kelo_connect_messages where id=mid and room_id=room) or not public.kelo_connect_can_read(room) then raise exception 'Conversación no disponible'; end if;
    update public.kelo_connect_members set last_read_id=greatest(coalesce(last_read_id,0), mid) where room_id=room and user_id=uid;
    return '{"ok":true}'::jsonb;
  elsif p_action='typing' then
    room:=(p_data->>'room')::uuid;
    if not public.kelo_connect_can_read(room) then raise exception 'Conversación no disponible'; end if;
    insert into public.kelo_connect_typing(room_id, user_id, until) values (room, uid, now()+interval '4 seconds')
    on conflict (room_id, user_id) do update set until=excluded.until;
    return '{"ok":true}'::jsonb;
  elsif p_action='request_dm' then
    other:=(p_data->>'user')::uuid;
    if other=uid or not (exists(select 1 from public.kelo_team t where t.user_id=other and t.active) or exists(select 1 from public.kelo_connect_profiles p where p.user_id=other and p.staff_kind='admin')) then raise exception 'Persona no disponible'; end if;
    if exists(select 1 from public.kelo_connect_blocks b where (b.blocker,b.blocked) in ((uid,other),(other,uid))) then raise exception 'No se puede contactar a este usuario'; end if;
    lo:=least(uid, other); hi:=greatest(uid, other);
    select d.room_id into existing from public.kelo_connect_dm d where d.user_lo=lo and d.user_hi=hi;
    if existing is not null then return jsonb_build_object('ok', true, 'room', existing, 'ready', true); end if;
    insert into public.kelo_connect_requests(kind, from_user, to_user) values ('dm', uid, other)
    on conflict do nothing returning id into existing;
    if existing is not null then
      perform public.kelo_connect_notify(other, 'request', null, null, actor||' quiere una conversación privada');
      perform public.kelo_connect_audit(uid, 'request_dm', null, other, '{}');
    end if;
    return jsonb_build_object('ok', true);
  elsif p_action='accept' then
    select * into req from public.kelo_connect_requests where id=(p_data->>'id')::uuid and status='pending' for update;
    if req.id is null or req.to_user<>uid then raise exception 'Solicitud no disponible'; end if;
    if req.kind='dm' then
      if exists(select 1 from public.kelo_connect_blocks b where (b.blocker,b.blocked) in ((req.from_user,req.to_user),(req.to_user,req.from_user))) then raise exception 'No se puede contactar a este usuario'; end if;
      lo:=least(req.from_user, req.to_user); hi:=greatest(req.from_user, req.to_user);
      select d.room_id into room from public.kelo_connect_dm d where d.user_lo=lo and d.user_hi=hi;
      if room is null then
        insert into public.kelo_connect_rooms(kind, visibility, name, created_by) values ('dm','private','Conversación privada', req.from_user) returning id into room;
        insert into public.kelo_connect_acl(room_id, read_role, post_role, join_policy) values (room, 'member', 'member', 'invite');
        insert into public.kelo_connect_dm(user_lo, user_hi, room_id) values (lo, hi, room);
        insert into public.kelo_connect_members(room_id, user_id, role) values (room, req.from_user, 'member'), (room, req.to_user, 'member');
      end if;
    else
      if not exists(select 1 from public.kelo_connect_rooms r where r.id=req.room_id and r.kind='group' and r.archived_at is null) then raise exception 'Grupo no disponible'; end if;
      room:=req.room_id;
      insert into public.kelo_connect_members(room_id, user_id, role) values (room, uid, 'member') on conflict do nothing;
    end if;
    update public.kelo_connect_requests set status='accepted', resolved_at=now(), room_id=coalesce(room_id, room) where id=req.id;
    perform public.kelo_connect_notify(req.from_user, 'accepted', room, null, public.kelo_connect_name(uid)||' aceptó tu solicitud');
    perform public.kelo_connect_audit(uid, 'accept', room, req.from_user, jsonb_build_object('request', req.id));
    return jsonb_build_object('ok', true, 'room', room);
  elsif p_action='reject' then
    update public.kelo_connect_requests set status='rejected', resolved_at=now() where id=(p_data->>'id')::uuid and to_user=uid and status='pending' returning * into req;
    if req.id is null then raise exception 'Solicitud no disponible'; end if;
    perform public.kelo_connect_audit(uid, 'reject', req.room_id, req.from_user, jsonb_build_object('request', req.id));
    return '{"ok":true}'::jsonb;
  elsif p_action='cancel' then
    update public.kelo_connect_requests set status='cancelled', resolved_at=now() where id=(p_data->>'id')::uuid and from_user=uid and status='pending' returning * into req;
    if req.id is null then raise exception 'Solicitud no disponible'; end if;
    return '{"ok":true}'::jsonb;
  elsif p_action='block' then
    other:=(p_data->>'user')::uuid;
    if other is null or other=uid then raise exception 'Persona no disponible'; end if;
    insert into public.kelo_connect_blocks(blocker, blocked) values (uid, other) on conflict do nothing;
    update public.kelo_connect_requests set status='cancelled', resolved_at=now() where status='pending' and ((from_user,to_user) in ((uid,other),(other,uid)));
    perform public.kelo_connect_audit(uid, 'block', null, other, '{}');
    return '{"ok":true}'::jsonb;
  elsif p_action='unblock' then
    delete from public.kelo_connect_blocks where blocker=uid and blocked=(p_data->>'user')::uuid;
    return '{"ok":true}'::jsonb;
  elsif p_action='group_create' then
    if char_length(trim(coalesce(p_data->>'name',''))) not between 1 and 80 then raise exception 'Nombre inválido'; end if;
    if char_length(coalesce(p_data->>'description',''))>500 or coalesce(p_data->>'visibility','') not in ('public','private') then raise exception 'Grupo inválido'; end if;
    insert into public.kelo_connect_rooms(kind, visibility, name, description, created_by)
    values ('group', p_data->>'visibility', trim(p_data->>'name'), coalesce(p_data->>'description',''), uid) returning id into room;
    insert into public.kelo_connect_acl(room_id, read_role, post_role, join_policy) values (room, 'member', 'member', case when p_data->>'visibility'='public' then 'open' else 'invite' end);
    insert into public.kelo_connect_members(room_id, user_id, role) values (room, uid, 'owner');
    perform public.kelo_connect_audit(uid, 'group_create', room, null, jsonb_build_object('visibility', p_data->>'visibility'));
    return jsonb_build_object('ok', true, 'room', room);
  elsif p_action='group_update' then
    room:=(p_data->>'room')::uuid;
    select * into mem from public.kelo_connect_members where room_id=room and user_id=uid;
    if coalesce(mem.role, '') not in ('owner','admin') or not exists(select 1 from public.kelo_connect_rooms where id=room and kind='group') then raise exception 'No puedes administrar este grupo'; end if;
    if p_data ? 'name' and char_length(trim(p_data->>'name')) not between 1 and 80 then raise exception 'Nombre inválido'; end if;
    if p_data ? 'description' and char_length(p_data->>'description')>500 then raise exception 'Descripción inválida'; end if;
    if p_data ? 'image_path' and coalesce(p_data->>'image_path','') not like 'rooms/'||room::text||'/'||uid::text||'/%' then raise exception 'Imagen no autorizada'; end if;
    update public.kelo_connect_rooms set
      name=case when p_data ? 'name' then trim(p_data->>'name') else name end,
      description=case when p_data ? 'description' then p_data->>'description' else description end,
      image_path=case when p_data ? 'image_path' then p_data->>'image_path' else image_path end
    where id=room;
    return '{"ok":true}'::jsonb;
  elsif p_action='invite' then
    room:=(p_data->>'room')::uuid; other:=(p_data->>'user')::uuid;
    select * into mem from public.kelo_connect_members where room_id=room and user_id=uid;
    if coalesce(mem.role, '') not in ('owner','admin','moderator') or not exists(select 1 from public.kelo_connect_rooms where id=room and kind='group' and archived_at is null) then raise exception 'No puedes invitar a este grupo'; end if;
    if other=uid or not (exists(select 1 from public.kelo_team t where t.user_id=other and t.active) or exists(select 1 from public.kelo_connect_profiles p where p.user_id=other and p.staff_kind='admin')) then raise exception 'Persona no disponible'; end if;
    if exists(select 1 from public.kelo_connect_blocks b where (b.blocker,b.blocked) in ((uid,other),(other,uid))) then raise exception 'No se puede contactar a este usuario'; end if;
    if exists(select 1 from public.kelo_connect_members where room_id=room and user_id=other) then return '{"ok":true,"ready":true}'::jsonb; end if;
    insert into public.kelo_connect_requests(kind, from_user, to_user, room_id) values ('group', uid, other, room) on conflict do nothing;
    perform public.kelo_connect_notify(other, 'invite', room, null, actor||' te invitó a un grupo');
    perform public.kelo_connect_audit(uid, 'invite', room, other, '{}');
    return '{"ok":true}'::jsonb;
  elsif p_action='join' then
    room:=(p_data->>'room')::uuid;
    select * into rpublic from public.kelo_connect_rooms where id=room and kind='group' and visibility='public' and archived_at is null;
    if rpublic.id is null then raise exception 'Grupo no disponible'; end if;
    insert into public.kelo_connect_members(room_id, user_id, role) values (room, uid, 'member') on conflict do nothing;
    return jsonb_build_object('ok', true, 'room', room);
  elsif p_action='kick' then
    room:=(p_data->>'room')::uuid; other:=(p_data->>'user')::uuid;
    select * into mem from public.kelo_connect_members where room_id=room and user_id=uid;
    select * into target from public.kelo_connect_members where room_id=room and user_id=other;
    if target.user_id is null or target.role='owner' or coalesce(mem.role, '') not in ('owner','admin') or (mem.role='admin' and target.role in ('admin','owner')) or not exists(select 1 from public.kelo_connect_rooms where id=room and kind='group') then raise exception 'No puedes expulsar a este miembro'; end if;
    delete from public.kelo_connect_members where room_id=room and user_id=other;
    perform public.kelo_connect_audit(uid, 'kick', room, other, '{}');
    return '{"ok":true}'::jsonb;
  elsif p_action='leave' then
    room:=(p_data->>'room')::uuid;
    select * into mem from public.kelo_connect_members where room_id=room and user_id=uid;
    if mem.user_id is null or not exists(select 1 from public.kelo_connect_rooms where id=room and kind='group') then raise exception 'No puedes abandonar este espacio'; end if;
    if mem.role='owner' and exists(select 1 from public.kelo_connect_members where room_id=room and user_id<>uid) then raise exception 'Transfiere la administración antes de salir'; end if;
    delete from public.kelo_connect_members where room_id=room and user_id=uid;
    if mem.role='owner' then update public.kelo_connect_rooms set archived_at=now() where id=room; end if;
    perform public.kelo_connect_audit(uid, 'leave', room, null, '{}');
    return '{"ok":true}'::jsonb;
  elsif p_action='role' then
    room:=(p_data->>'room')::uuid; other:=(p_data->>'user')::uuid;
    if coalesce(p_data->>'role','') not in ('admin','moderator','member') then raise exception 'Rol inválido'; end if;
    select * into mem from public.kelo_connect_members where room_id=room and user_id=uid;
    select * into target from public.kelo_connect_members where room_id=room and user_id=other;
    if coalesce(mem.role, '') not in ('owner','admin') or target.role='owner' or target.user_id is null or (mem.role='admin' and target.role='admin') then raise exception 'No puedes cambiar este rol'; end if;
    update public.kelo_connect_members set role=p_data->>'role' where room_id=room and user_id=other;
    perform public.kelo_connect_audit(uid, 'role', room, other, jsonb_build_object('role', p_data->>'role'));
    return '{"ok":true}'::jsonb;
  elsif p_action='transfer' then
    room:=(p_data->>'room')::uuid; other:=(p_data->>'user')::uuid;
    if not exists(select 1 from public.kelo_connect_members where room_id=room and user_id=uid and role='owner') then raise exception 'Solo la administración del grupo puede transferirse'; end if;
    if not exists(select 1 from public.kelo_connect_members where room_id=room and user_id=other) then raise exception 'Miembro no disponible'; end if;
    update public.kelo_connect_members set role='owner' where room_id=room and user_id=other;
    update public.kelo_connect_members set role='admin' where room_id=room and user_id=uid;
    perform public.kelo_connect_audit(uid, 'transfer', room, other, '{}');
    return '{"ok":true}'::jsonb;
  elsif p_action='pin' then
    select * into msg from public.kelo_connect_messages where id=(p_data->>'message')::bigint and deleted_at is null;
    select * into mem from public.kelo_connect_members where room_id=msg.room_id and user_id=uid;
    if msg.id is null or coalesce(mem.role, '') not in ('owner','admin','moderator') then raise exception 'No puedes fijar este mensaje'; end if;
    update public.kelo_connect_messages set pinned=coalesce((p_data->>'pinned')::boolean, true) where id=msg.id;
    return '{"ok":true}'::jsonb;
  elsif p_action='mute' then
    room:=(p_data->>'room')::uuid;
    if not public.kelo_connect_can_read(room) then raise exception 'Conversación no disponible'; end if;
    update public.kelo_connect_members set muted=coalesce((p_data->>'muted')::boolean, true) where room_id=room and user_id=uid;
    return '{"ok":true}'::jsonb;
  elsif p_action='profile' then
    other:=coalesce(nullif(p_data->>'user','')::uuid, uid);
    if not (other=uid or exists(select 1 from public.kelo_team t where t.user_id=other and t.active) or exists(select 1 from public.kelo_connect_profiles p where p.user_id=other and p.staff_kind='admin')) then raise exception 'Perfil no disponible'; end if;
    visible:=other=uid or is_admin or exists(select 1 from public.kelo_connect_profiles where user_id=other and stats_visible);
    won:=null; open_count:=null;
    if visible and to_regclass('public.kelo_assignments') is not null and to_regclass('public.kelo_opportunities') is not null then
      execute 'select count(*) from public.kelo_assignments a join public.kelo_opportunities o using (account, peer) where a.seller_id=$1 and o.stage=''won''' into won using other;
      execute 'select count(*) from public.kelo_assignments a join public.kelo_opportunities o using (account, peer) where a.seller_id=$1 and o.stage not in (''won'',''lost'')' into open_count using other;
    end if;
    return jsonb_build_object(
      'id', other, 'name', public.kelo_connect_name(other),
      'role_label', case when exists(select 1 from public.kelo_connect_profiles where user_id=other and staff_kind='admin') then 'Administrador' else 'Vendedor' end,
      'prestige', null,
      'bio', coalesce((select bio from public.kelo_connect_profiles where user_id=other), ''),
      'status_text', coalesce((select status_text from public.kelo_connect_profiles where user_id=other), ''),
      'avatar_path', (select avatar_path from public.kelo_connect_profiles where user_id=other),
      'presence', coalesce((select state from public.kelo_connect_presence where user_id=other),'offline'),
      'last_seen', (select last_seen from public.kelo_connect_presence where user_id=other),
      'joined', null,
      'stats_visible', coalesce((select stats_visible from public.kelo_connect_profiles where user_id=other), false),
      'stats', case when visible then jsonb_build_object('won', won, 'open', open_count, 'source', 'crm') else null end,
      'medals', '[]'::jsonb,
      'showcase', coalesce((select to_jsonb(showcase) from public.kelo_connect_profiles where user_id=other), '[]'::jsonb),
      'blocked', exists(select 1 from public.kelo_connect_blocks where blocker=uid and blocked=other),
      'self', other=uid
    );
  elsif p_action='profile_set' then
    if p_data ? 'bio' and char_length(p_data->>'bio')>280 then raise exception 'Descripción inválida'; end if;
    if p_data ? 'status_text' and char_length(p_data->>'status_text')>80 then raise exception 'Estado inválido'; end if;
    if p_data ? 'showcase' and jsonb_typeof(p_data->'showcase')='array' and jsonb_array_length(p_data->'showcase')>0 and to_regclass('public.kelo_prestige_awards') is null then raise exception 'No hay logros verificados para exhibir'; end if;
    if p_data ? 'avatar_path' and coalesce(p_data->>'avatar_path','') not like 'avatars/'||uid::text||'/%' then raise exception 'Fotografía no autorizada'; end if;
    update public.kelo_connect_profiles set
      bio=case when p_data ? 'bio' then p_data->>'bio' else bio end,
      status_text=case when p_data ? 'status_text' then p_data->>'status_text' else status_text end,
      stats_visible=case when p_data ? 'stats_visible' then coalesce((p_data->>'stats_visible')::boolean, false) else stats_visible end,
      avatar_path=case when p_data ? 'avatar_path' then nullif(p_data->>'avatar_path','') else avatar_path end,
      updated_at=now()
    where user_id=uid;
    return '{"ok":true}'::jsonb;
  elsif p_action='notify_read' then
    if nullif(p_data->>'id','') is null then update public.kelo_connect_notifications set read_at=now() where user_id=uid and read_at is null;
    else update public.kelo_connect_notifications set read_at=now() where user_id=uid and id=(p_data->>'id')::bigint; end if;
    return '{"ok":true}'::jsonb;
  elsif p_action='upload_ticket' then
    file_mime:=coalesce(p_data->>'mime',''); file_bytes:=(p_data->>'bytes')::int;
    if file_mime not in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') then raise exception 'Tipo de archivo no permitido'; end if;
    if file_bytes is null or file_bytes<1 or file_bytes>10485760 then raise exception 'Tamaño de archivo no permitido'; end if;
    safe:=left(regexp_replace(coalesce(nullif(p_data->>'name',''),'archivo'), '[^A-Za-z0-9._-]', '_', 'g'), 80);
    if coalesce(p_data->>'purpose','message')='avatar' then folder:='avatars/'||uid::text||'/'||gen_random_uuid()::text||'/'||safe;
    elsif p_data->>'purpose'='room' then
      room:=(p_data->>'room')::uuid;
      if not exists(select 1 from public.kelo_connect_members where room_id=room and user_id=uid and role in ('owner','admin')) then raise exception 'No puedes cambiar esta imagen'; end if;
      folder:='rooms/'||room::text||'/'||uid::text||'/'||gen_random_uuid()::text||'/'||safe;
    else
      room:=(p_data->>'room')::uuid;
      if not public.kelo_connect_can_read(room) then raise exception 'Conversación no disponible'; end if;
      folder:=room::text||'/'||uid::text||'/'||gen_random_uuid()::text||'/'||safe;
    end if;
    return jsonb_build_object('ok', true, 'path', folder);
  elsif p_action='audit' then
    if not is_admin then raise exception 'Acceso denegado'; end if;
    return jsonb_build_object('events', coalesce((select jsonb_agg(item) from (
      select jsonb_build_object('id', a.id, 'action', a.action, 'actor', public.kelo_connect_name(a.actor), 'target', public.kelo_connect_name(a.target), 'room', a.room_id, 'created_at', a.created_at) item
      from public.kelo_connect_audit a order by a.id desc limit 40) s), '[]'::jsonb));
  else raise exception 'Acción desconocida';
  end if;
end $$;

alter table public.kelo_connect_rooms enable row level security;
alter table public.kelo_connect_acl enable row level security;
alter table public.kelo_connect_members enable row level security;
alter table public.kelo_connect_messages enable row level security;
alter table public.kelo_connect_reactions enable row level security;
alter table public.kelo_connect_attachments enable row level security;
alter table public.kelo_connect_requests enable row level security;
alter table public.kelo_connect_dm enable row level security;
alter table public.kelo_connect_blocks enable row level security;
alter table public.kelo_connect_profiles enable row level security;
alter table public.kelo_connect_presence enable row level security;
alter table public.kelo_connect_typing enable row level security;
alter table public.kelo_connect_notifications enable row level security;
alter table public.kelo_connect_audit enable row level security;
alter table public.kelo_connect_rooms force row level security;
alter table public.kelo_connect_members force row level security;
alter table public.kelo_connect_messages force row level security;
alter table public.kelo_connect_reactions force row level security;
alter table public.kelo_connect_attachments force row level security;
alter table public.kelo_connect_requests force row level security;
alter table public.kelo_connect_dm force row level security;
alter table public.kelo_connect_blocks force row level security;
alter table public.kelo_connect_profiles force row level security;
alter table public.kelo_connect_presence force row level security;
alter table public.kelo_connect_typing force row level security;
alter table public.kelo_connect_notifications force row level security;
alter table public.kelo_connect_audit force row level security;

create policy kelo_connect_rooms_read on public.kelo_connect_rooms for select to authenticated
using (public.kelo_connect_can_read(id) or (kind='group' and visibility='public' and archived_at is null and public.kelo_connect_is_staff()));
create policy kelo_connect_members_read on public.kelo_connect_members for select to authenticated using (public.kelo_connect_can_read(room_id));
create policy kelo_connect_messages_read on public.kelo_connect_messages for select to authenticated using (public.kelo_connect_can_read(room_id));
create policy kelo_connect_reactions_read on public.kelo_connect_reactions for select to authenticated using (exists(select 1 from public.kelo_connect_messages m where m.id=message_id and public.kelo_connect_can_read(m.room_id)));
create policy kelo_connect_attachments_read on public.kelo_connect_attachments for select to authenticated using (public.kelo_connect_can_read(room_id));
create policy kelo_connect_requests_read on public.kelo_connect_requests for select to authenticated using (from_user=auth.uid() or to_user=auth.uid());
create policy kelo_connect_blocks_read on public.kelo_connect_blocks for select to authenticated using (blocker=auth.uid());
create policy kelo_connect_profiles_read on public.kelo_connect_profiles for select to authenticated using (public.kelo_connect_is_staff());
create policy kelo_connect_presence_read on public.kelo_connect_presence for select to authenticated using (public.kelo_connect_is_staff());
create policy kelo_connect_typing_read on public.kelo_connect_typing for select to authenticated using (public.kelo_connect_can_read(room_id));
create policy kelo_connect_notifications_read on public.kelo_connect_notifications for select to authenticated using (user_id=auth.uid());

revoke all on public.kelo_connect_rooms, public.kelo_connect_acl, public.kelo_connect_members, public.kelo_connect_messages, public.kelo_connect_reactions, public.kelo_connect_attachments, public.kelo_connect_requests, public.kelo_connect_dm, public.kelo_connect_blocks, public.kelo_connect_profiles, public.kelo_connect_presence, public.kelo_connect_typing, public.kelo_connect_notifications, public.kelo_connect_audit from public, anon, authenticated;
grant select on public.kelo_connect_rooms, public.kelo_connect_members, public.kelo_connect_messages, public.kelo_connect_reactions, public.kelo_connect_attachments, public.kelo_connect_requests, public.kelo_connect_blocks, public.kelo_connect_profiles, public.kelo_connect_presence, public.kelo_connect_typing, public.kelo_connect_notifications to authenticated;
revoke all on function public.kelo_connect(text, jsonb), public.kelo_connect_is_staff(), public.kelo_connect_can_read(uuid), public.kelo_connect_name(uuid), public.kelo_connect_can_read_object(text), public.kelo_connect_can_write_object(text), public.kelo_connect_emit(text, uuid, text), public.kelo_connect_on_crm_event(), public.kelo_connect_on_team(), public.kelo_connect_notify(uuid, text, uuid, bigint, text), public.kelo_connect_audit(uuid, text, uuid, uuid, jsonb), public.kelo_connect_ensure(uuid, boolean) from public, anon;
grant execute on function public.kelo_connect(text, jsonb), public.kelo_connect_is_staff(), public.kelo_connect_can_read(uuid), public.kelo_connect_can_read_object(text), public.kelo_connect_can_write_object(text) to authenticated;

do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kelo_connect_messages') then alter publication supabase_realtime add table public.kelo_connect_messages; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kelo_connect_reactions') then alter publication supabase_realtime add table public.kelo_connect_reactions; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kelo_connect_typing') then alter publication supabase_realtime add table public.kelo_connect_typing; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kelo_connect_presence') then alter publication supabase_realtime add table public.kelo_connect_presence; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kelo_connect_notifications') then alter publication supabase_realtime add table public.kelo_connect_notifications; end if;
  end if;
  if to_regclass('storage.buckets') is not null then
    begin
      insert into storage.buckets(id, name, public, file_size_limit) values ('kelo-connect','kelo-connect', false, 10485760) on conflict (id) do nothing;
    exception when others then
      raise warning 'kelo-connect bucket: %', sqlerrm;
    end;
  end if;
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists kelo_connect_object_read on storage.objects';
    execute 'drop policy if exists kelo_connect_object_write on storage.objects';
    execute 'create policy kelo_connect_object_read on storage.objects for select to authenticated using (bucket_id=''kelo-connect'' and public.kelo_connect_can_read_object(name))';
    execute 'create policy kelo_connect_object_write on storage.objects for insert to authenticated with check (bucket_id=''kelo-connect'' and public.kelo_connect_can_write_object(name))';
  end if;
end $$;
