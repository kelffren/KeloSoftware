-- Run in one transaction and roll it back. All identities are temporary test fixtures.
select set_config('test.candidate',gen_random_uuid()::text,true),
       set_config('test.other',gen_random_uuid()::text,true),
       set_config('test.admin',gen_random_uuid()::text,true);
insert into auth.users(id,email,role,raw_app_meta_data)
select current_setting('test.'||kind)::uuid, current_setting('test.'||kind)||'@example.invalid',
'authenticated',case when kind='admin' then '{"kelo_admin":true}'::jsonb else '{}'::jsonb end
from unnest(array['candidate','other','admin']) kind;
update auth.users set role='authenticated' where id=current_setting('test.candidate')::uuid;
do $$begin
 if (select role from auth.users where id=current_setting('test.candidate')::uuid)<>'kelo_candidate' then raise exception 'Default role overwrote candidate'; end if;
end $$;
select set_config('request.jwt.claim.sub',current_setting('test.candidate'),true);
set local role kelo_candidate;
do $$
begin
 if (select count(status) from public.kelo_seller_requests) <> 1 then raise exception 'RLS isolation failed'; end if;
 if exists(select from pg_class where relnamespace='public'::regnamespace and relkind in ('r','v','m','p') and relname<>'kelo_seller_requests' and has_any_column_privilege(current_user,oid,'select')) then raise exception 'Business data grant'; end if;
 if exists(select from pg_proc where pronamespace='public'::regnamespace and proname like 'kelo%' and has_function_privilege(current_user,oid,'execute')) then raise exception 'Business RPC grant'; end if;
 if has_table_privilege(current_user,'public.kelo_seller_requests','update') then raise exception 'Candidate update grant'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.admin'),true);
set local role authenticated;
select public.kelo_decide_seller(current_setting('test.candidate')::uuid,'approved');
select public.kelo_decide_seller(current_setting('test.candidate')::uuid,'approved');
select public.kelo_decide_seller(current_setting('test.other')::uuid,'rejected');
reset role;
do $$
begin
 if not exists(select from auth.users u join public.kelo_team t on t.user_id=u.id join public.kelo_seller_requests r on r.user_id=u.id where u.id=current_setting('test.candidate')::uuid and u.role='authenticated' and u.raw_app_meta_data @> '{"kelo_seller":true}' and t.active and r.status='approved' and r.decided_by=current_setting('test.admin')::uuid) then raise exception 'Approval failed'; end if;
 if not exists(select from auth.users u join public.kelo_seller_requests r on r.user_id=u.id where u.id=current_setting('test.other')::uuid and u.role='kelo_candidate' and r.status='rejected' and not exists(select from public.kelo_team where user_id=u.id)) then raise exception 'Rejection failed'; end if;
end $$;
-- Provoke a directory constraint failure and retry inside rolled-back fixtures.
select set_config('test.retry',gen_random_uuid()::text,true);
insert into auth.users(id,email,role) values(current_setting('test.retry')::uuid,'retry@example.invalid','authenticated');
insert into public.kelo_team(user_id,display_name) values(current_setting('test.retry')::uuid,'Fixture');
do $$
begin
 begin
   perform public.kelo_decide_seller(current_setting('test.retry')::uuid,'approved');
   raise exception 'Expected fixture conflict';
 exception when unique_violation then null; end;
 if (select role from auth.users where id=current_setting('test.retry')::uuid)<>'kelo_candidate' or
    (select status from public.kelo_seller_requests where user_id=current_setting('test.retry')::uuid)<>'pending' then raise exception 'Partial approval persisted'; end if;
 delete from public.kelo_team where user_id=current_setting('test.retry')::uuid;
 perform public.kelo_decide_seller(current_setting('test.retry')::uuid,'approved');
end $$;
