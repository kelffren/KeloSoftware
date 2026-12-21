begin;
do $$
declare
 k jsonb:=jsonb_build_object('key',encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'));
 res jsonb; ord jsonb;
begin
 res:=public.kelo_study_time('status',k);
 assert (res->>'today')::int=0;
 begin perform public.kelo_study_time('panel'); raise exception 'admin exposed'; exception when insufficient_privilege then null;end;
 res:=public.kelo_study_time('tick',k||jsonb_build_object('id',gen_random_uuid(),'seconds',9));
 assert (res->>'today')::int=9;
 res:=public.kelo_study_time('redeem',k||jsonb_build_object('id',gen_random_uuid(),'gems',20,'bonus',5));
 assert (res->>'reward')::int=300;
 res:=public.kelo_study_time('order',k||'{"sku":"m10","cents":79}'::jsonb);
 ord:=res->'order'||jsonb_build_object('receipt',gen_random_uuid());
 perform set_config('request.jwt.claims',jsonb_build_object('sub',gen_random_uuid(),'app_metadata',jsonb_build_object('kelo_admin',true))::text,true);
 perform public.kelo_study_time('save',res->'config');
 perform public.kelo_study_time('grant',jsonb_build_object('code',res->>'code','minutes',5,'id',gen_random_uuid()));
 perform public.kelo_study_time('approve',ord);
 perform public.kelo_study_time('approve',ord);
 perform set_config('request.jwt.claims','{}',true);
 res:=public.kelo_study_time('status',k);
 assert (res->>'paid')::int=900;
end $$;
select 'ok' as validation;
rollback;
