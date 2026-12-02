-- Public applicants receive a dedicated PostgREST role with no business grants.
create role kelo_candidate nologin noinherit;
grant kelo_candidate to authenticator;
grant usage on schema public, auth to kelo_candidate;
grant execute on function auth.uid() to kelo_candidate;

create table public.kelo_seller_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid,
  check ((status = 'pending') = (decided_at is null)),
  check ((decided_by is null) = (decided_at is null))
);
create index kelo_requests_created on public.kelo_seller_requests (created_at desc);
alter table public.kelo_seller_requests enable row level security;
revoke all on public.kelo_seller_requests from public,anon,authenticated,kelo_candidate;
grant select on public.kelo_seller_requests to authenticated;
grant select (user_id,status) on public.kelo_seller_requests to kelo_candidate;
create policy request_candidate on public.kelo_seller_requests for select to kelo_candidate
using (user_id = (select auth.uid()));
create policy request_staff on public.kelo_seller_requests for select to authenticated
using (user_id = (select auth.uid()) or (select auth.jwt())->'app_metadata'->'kelo_admin' = 'true'::jsonb);

create function public.kelo_candidate_identity() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.raw_app_meta_data @> '{"kelo_admin":true}' or new.raw_app_meta_data @> '{"kelo_seller":true}' then return new; end if;
  if new.email is not null then new.role := 'kelo_candidate'; end if;
  return new;
end $$;
create trigger kelo_candidate_identity before insert on auth.users for each row execute function public.kelo_candidate_identity();
-- Auth can assign its default role again after creating the identity.
create trigger kelo_keep_candidate_role before update of role on auth.users for each row
when (old.role = 'kelo_candidate') execute function public.kelo_candidate_identity();
create function public.kelo_record_application() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.kelo_seller_requests(user_id,email) values(new.id,new.email);
  return new;
end $$;
create trigger kelo_record_application after insert on auth.users for each row when (new.role = 'kelo_candidate') execute function public.kelo_record_application();

create function public.kelo_decide_seller(candidate uuid, decision text) returns text
language plpgsql security definer set search_path='' as $$
declare current_request public.kelo_seller_requests; candidate_email text;
begin
  if not exists(select from auth.users where id=auth.uid() and raw_app_meta_data @> '{"kelo_admin":true}') then
    raise insufficient_privilege using message='Se requiere administrador';
  end if;
  if decision is null or decision not in ('approved','rejected') then raise exception 'Decisión inválida'; end if;
  select * into strict current_request from public.kelo_seller_requests where user_id=candidate for update;
  if current_request.status=decision then return decision; end if;
  if current_request.status<>'pending' then raise exception 'Solicitud ya procesada'; end if;
  if decision='approved' then
    update auth.users set role='authenticated', raw_app_meta_data=coalesce(raw_app_meta_data,'{}') || '{"kelo_seller":true}'::jsonb, updated_at=now()
    where id=candidate and role='kelo_candidate' returning email into strict candidate_email;
    insert into public.kelo_team(user_id,display_name,active) values(candidate,split_part(candidate_email,'@',1),true);
  end if;
  update public.kelo_seller_requests set status=decision,decided_by=auth.uid(),decided_at=now() where user_id=candidate;
  return decision;
end $$;
revoke all on function public.kelo_candidate_identity(),public.kelo_record_application(),public.kelo_decide_seller(uuid,text) from public,anon,authenticated,kelo_candidate;
grant execute on function public.kelo_decide_seller(uuid,text) to authenticated;
alter publication supabase_realtime add table public.kelo_seller_requests (user_id,status);
