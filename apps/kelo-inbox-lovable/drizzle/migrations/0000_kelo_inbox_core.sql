CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
    AND lower(u.email) = lower(nullif(current_setting('kelo.owner_email', true), '')) AND u.email_confirmed_at IS NOT NULL)
$$;
REVOKE ALL ON FUNCTION public.is_owner() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;

CREATE TABLE public.meta_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  verify_token text,
  waba_id text,
  phone_number_id text,
  phone_display text,
  waba_name text,
  ad_account_id text,
  credentials_ok boolean NOT NULL DEFAULT false,
  subscribed boolean NOT NULL DEFAULT false,
  last_validated_at timestamptz,
  last_error text,
  webhook_verified_at timestamptz,
  last_webhook_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.meta_settings TO authenticated;
GRANT ALL ON public.meta_settings TO service_role;
ALTER TABLE public.meta_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads settings" ON public.meta_settings FOR SELECT TO authenticated USING (public.is_owner());

CREATE TABLE public.meta_secrets (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  access_token text,
  app_secret text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.meta_secrets FROM anon, authenticated;
GRANT ALL ON public.meta_secrets TO service_role;
ALTER TABLE public.meta_secrets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.wa_contacts (
  wa_id text PRIMARY KEY,
  name text,
  last_message_at timestamptz,
  last_inbound_at timestamptz,
  last_preview text,
  referral jsonb,
  unread int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.wa_contacts TO authenticated;
GRANT ALL ON public.wa_contacts TO service_role;
ALTER TABLE public.wa_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads contacts" ON public.wa_contacts FOR SELECT TO authenticated USING (public.is_owner());
CREATE POLICY "owner updates contacts" ON public.wa_contacts FOR UPDATE TO authenticated USING (public.is_owner()) WITH CHECK (public.is_owner());

CREATE TABLE public.wa_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wamid text UNIQUE,
  wa_id text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('in','out')),
  msg_type text NOT NULL DEFAULT 'text',
  body text,
  contact_name text,
  sent_at timestamptz NOT NULL DEFAULT now(),
  referral jsonb,
  status text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wa_messages_wa_id_idx ON public.wa_messages (wa_id, sent_at);
GRANT SELECT ON public.wa_messages TO authenticated;
GRANT ALL ON public.wa_messages TO service_role;
ALTER TABLE public.wa_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads messages" ON public.wa_messages FOR SELECT TO authenticated USING (public.is_owner());

CREATE TABLE public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  received_at timestamptz NOT NULL DEFAULT now(),
  accepted boolean NOT NULL,
  reason text,
  payload jsonb
);
GRANT SELECT ON public.webhook_events TO authenticated;
GRANT ALL ON public.webhook_events TO service_role;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads events" ON public.webhook_events FOR SELECT TO authenticated USING (public.is_owner());

INSERT INTO public.meta_settings (id) VALUES (1);
INSERT INTO public.meta_secrets (id) VALUES (1);