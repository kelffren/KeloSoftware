-- Inbound messages only; this test rolls its synthetic account back.
begin;
do $$
declare acct text:=gen_random_uuid()::text; labels text[];
begin
  insert into public.kelo_accounts(id,label,token) values(acct,'QA','');
  insert into public.kelo_messages(account,id,peer,direction,ts) values
    (acct,'first','12025550101','in',1),(acct,'again','12025550101','in',2),
    (acct,'other','12025550102','in',3);
  perform set_config('request.jwt.claims','{"app_metadata":{"kelo_admin":true}}',true);
  select array_agg(label order by peer) into labels from
    public.kelo_inbox_buyer_labels(acct,array['12025550101','12025550102']);
  if labels is distinct from array['Comprador 1','Comprador 2'] then raise exception 'Numeración incorrecta'; end if;
  if (select count(*) from public.kelo_crm_queue() q join public.kelo_opportunities o on q.id=o.id where o.account=acct and q.label=any(labels))<>2 then raise exception 'Cola incorrecta'; end if;
  perform set_config('request.jwt.claims','{}',true);
  if exists(select from public.kelo_inbox_buyer_labels(acct,array['12025550101'])) then raise exception 'Acceso a teléfonos'; end if;
end $$;
rollback;
