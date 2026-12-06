-- Configure reminders using the existing Vault. No VAPID or cron secret is committed.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- The scheduler secret is generated in PostgreSQL; only Vault and the authenticated worker read it.
select vault.create_secret(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
  'kelo_reminders_cron_secret','KELO reminder worker authentication')
where not exists(select from vault.secrets where name='kelo_reminders_cron_secret');

-- Cold-start workers race safely: one stable VAPID pair is saved, never silently rotated.
create function public.kelo_reminder_config(p_public text,p_private text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare pub text; priv text; cron_secret text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('kelo_reminders_vapid'));
  select decrypted_secret into pub from vault.decrypted_secrets where name='kelo_reminders_vapid_public';
  select decrypted_secret into priv from vault.decrypted_secrets where name='kelo_reminders_vapid_private';
  if pub is null and priv is null then
    if coalesce(p_public,'') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_private,'') !~ '^[A-Za-z0-9_-]{43}$' then
      raise exception 'Invalid key material';
    end if;
    perform vault.create_secret(p_public,'kelo_reminders_vapid_public','Stable public Web Push key');
    perform vault.create_secret(p_private,'kelo_reminders_vapid_private','Private Web Push key');
    pub:=p_public; priv:=p_private;
  elsif pub is null or priv is null then
    raise exception 'Incomplete VAPID config';
  end if;
  select decrypted_secret into strict cron_secret from vault.decrypted_secrets where name='kelo_reminders_cron_secret';
  return jsonb_build_object('publicKey',pub,'privateKey',priv,'cronSecret',cron_secret);
end $$;
revoke all on function public.kelo_reminder_config(text,text) from public,anon,authenticated;
grant execute on function public.kelo_reminder_config(text,text) to service_role;

-- Mobile test: authenticated user can test only their enrolled device once per minute.
alter table public.kelo_push_devices add column last_test_at timestamptz;
create function public.kelo_reminder_test_claim(p_owner uuid,p_endpoint text)
returns jsonb language sql security definer set search_path='' as $$
  update public.kelo_push_devices
  set last_test_at=now()
  where owner=p_owner and endpoint=p_endpoint
    and (last_test_at is null or last_test_at<now()-interval '1 minute')
  returning subscription;
$$;
revoke all on function public.kelo_reminder_test_claim(uuid,text) from public,anon,authenticated;
grant execute on function public.kelo_reminder_test_claim(uuid,text) to service_role;

-- Cron checks only eligible, unclaimed dues, so idle minutes consume no Edge invocations.
create function public.kelo_reminder_pending()
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select from public.kelo_reservations r
    join public.kelo_opportunities o on o.id=r.opportunity_id
    join public.kelo_crm_tasks t on t.id in(r.confirmation_task,r.sale_task)
    join public.kelo_push_devices d on d.owner=r.creator
    join auth.users u on u.id=d.owner
    left join public.kelo_push_deliveries l on l.task_id=t.id and l.device_id=d.id
    where t.completed_at is null and o.stage not in ('won','lost')
      and t.due_at<=now() and t.due_at>now()-interval '24 hours'
      and (t.id<>r.confirmation_task or r.sale_at>now())
      and coalesce(l.attempts,0)<3 and l.sent_at is null and coalesce(l.lease_until,'-infinity')<=now()
      and (coalesce(u.raw_app_meta_data->>'kelo_admin'='true',false) or exists(
        select from public.kelo_assignments x join public.kelo_team s on s.user_id=x.seller_id
        where (x.account,x.peer)=(o.account,o.peer) and x.seller_id=d.owner and s.active))
  );
$$;
revoke all on function public.kelo_reminder_pending() from public,anon,authenticated;
grant execute on function public.kelo_reminder_pending() to service_role;

-- Register the job, but keep inactive until the deployed Edge handler passes its health check.
select cron.schedule('kelo-reminders-minute','* * * * *', $job$
  select net.http_post(
    url := 'https://ypsxzgblhgoadofzqdzc.supabase.co/functions/v1/kelo-reminders',
    headers := jsonb_build_object('Content-Type','application/json','x-kelo-cron',
      (select decrypted_secret from vault.decrypted_secrets where name='kelo_reminders_cron_secret')),
    body := '{"action":"dispatch"}'::jsonb, timeout_milliseconds:=20000
  ) where public.kelo_reminder_pending();
$job$);
select cron.alter_job(job_id:=jobid,active:=false) from cron.job where jobname='kelo-reminders-minute';
