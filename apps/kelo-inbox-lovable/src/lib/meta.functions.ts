import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: { rpc: (fn: "is_owner") => PromiseLike<{ data: boolean | null; error: unknown }> } };

async function assertOwner(context: unknown) {
  const { data, error } = await (context as Ctx).supabase.rpc("is_owner");
  if (error || data !== true) throw new Error("Acceso denegado: solo el propietario verificado puede hacer esto.");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function loadSecrets() {
  const db = await admin();
  const { data, error } = await db.from("meta_secrets").select("access_token, app_secret").eq("id", 1).single();
  if (error) throw new Error(`Base de datos: ${error.message}`);
  return data;
}

async function loadSettings() {
  const db = await admin();
  const { data, error } = await db.from("meta_settings").select("*").eq("id", 1).single();
  if (error) throw new Error(`Base de datos: ${error.message}`);
  return data;
}

// Magic link only for the owner email; validated on the server.
export const requestMagicLink = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().trim().email().max(254), redirectTo: z.string().url() }).parse(d))
  .handler(async ({ data }) => {
    const { OWNER_EMAIL } = await import("./meta.server");
    if (data.email.toLowerCase() !== OWNER_EMAIL) return { ok: false, error: "Este email no tiene acceso a KELO Inbox." };
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await sb.auth.signInWithOtp({ email: OWNER_EMAIL, options: { emailRedirectTo: data.redirectTo } });
    if (error) return { ok: false, error: `No se pudo enviar el enlace: ${error.message}` };
    return { ok: true, error: null };
  });

export const getConnection = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context);
    const { webhookUrls } = await import("./meta.server");
    const s = await loadSettings();
    const sec = await loadSecrets();
    const db = await admin();
    const { count: msgCount } = await db.from("wa_messages").select("id", { count: "exact", head: true });
    const { data: lastEvent } = await db
      .from("webhook_events")
      .select("received_at, accepted, reason")
      .order("received_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return {
      ...s,
      has_access_token: !!sec.access_token,
      has_app_secret: !!sec.app_secret,
      urls: webhookUrls(),
      message_count: msgCount ?? 0,
      last_event: lastEvent ?? null,
    };
  });

export const startSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ regenerate: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertOwner(context);
    const { randomToken } = await import("./meta.server");
    const s = await loadSettings();
    if (s.verify_token && !data.regenerate) return { verify_token: s.verify_token };
    const token = randomToken();
    const db = await admin();
    const { error } = await db
      .from("meta_settings")
      .update({ verify_token: token, webhook_verified_at: null, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) throw new Error(`Base de datos: ${error.message}`);
    return { verify_token: token };
  });

const credSchema = z.object({
  access_token: z.string().trim().max(1000).optional(),
  app_secret: z.string().trim().max(200).optional(),
  waba_id: z.string().trim().regex(/^\d{5,30}$/, "WABA ID debe ser numérico"),
  phone_number_id: z.string().trim().regex(/^\d{5,30}$/).optional().or(z.literal("")),
  ad_account_id: z.string().trim().regex(/^(act_)?\d{5,30}$/).optional().or(z.literal("")),
});

export const saveCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => credSchema.parse(d))
  .handler(async ({ context, data }) => {
    await assertOwner(context);
    const { graph, GraphError } = await import("./meta.server");
    const db = await admin();
    const prev = await loadSecrets();
    const token = data.access_token || prev.access_token;
    const secret = data.app_secret || prev.app_secret;
    const steps: { step: string; ok: boolean; detail: string }[] = [];
    const fail = async (msg: string) => {
      await db.from("meta_settings").update({ credentials_ok: false, last_error: msg, last_validated_at: new Date().toISOString() }).eq("id", 1);
      return { ok: false, error: msg, steps };
    };
    if (!token) return fail("Falta el access token.");
    if (!secret) return fail("Falta el app secret.");
    try {
      // 1. App secret: validate via debug_token with app access token.
      const app = await graph<{ id: string; name?: string }>("/app", token);
      const dbg = await graph<{ data?: { is_valid?: boolean; app_id?: string } }>("/debug_token", `${app.id}|${secret}`, {
        query: { input_token: token },
      }).catch((e: unknown) => {
        throw new Error(`App secret inválido o no corresponde a la app ${app.id}: ${e instanceof Error ? e.message : e}`);
      });
      if (!dbg.data?.is_valid) throw new Error("El access token no es válido según debug_token (¿caducado?).");
      steps.push({ step: "Token y app secret", ok: true, detail: `App ${app.name ?? app.id}` });

      // 2. WABA
      const waba = await graph<{ id: string; name?: string }>(`/${data.waba_id}`, token, { query: { fields: "id,name" } });
      steps.push({ step: "WABA", ok: true, detail: waba.name ?? waba.id });

      // 3. Phone (autodetect)
      const phones = await graph<{ data: { id: string; display_phone_number: string; verified_name?: string }[] }>(
        `/${data.waba_id}/phone_numbers`,
        token,
        { query: { fields: "id,display_phone_number,verified_name" } },
      );
      let phone = phones.data.find((p) => p.id === data.phone_number_id);
      if (data.phone_number_id && !phone) throw new Error(`El Phone ID ${data.phone_number_id} no pertenece a esta WABA.`);
      phone ??= phones.data[0];
      if (!phone) throw new Error("Esta WABA no tiene números de teléfono.");
      steps.push({ step: "Número", ok: true, detail: `${phone.display_phone_number} (${phone.id})` });

      // 4. Subscribe app to WABA
      await graph(`/${data.waba_id}/subscribed_apps`, token, { method: "POST" });
      steps.push({ step: "Suscripción webhook (subscribed_apps)", ok: true, detail: "Suscrita" });

      // 5. Ad account (optional, independent)
      let adAccount: string | null = null;
      if (data.ad_account_id) {
        adAccount = data.ad_account_id.startsWith("act_") ? data.ad_account_id : `act_${data.ad_account_id}`;
        try {
          const acc = await graph<{ name?: string }>(`/${adAccount}`, token, { query: { fields: "name,account_status" } });
          steps.push({ step: "Cuenta publicitaria", ok: true, detail: acc.name ?? adAccount });
        } catch (e) {
          steps.push({ step: "Cuenta publicitaria", ok: false, detail: e instanceof Error ? e.message : String(e) });
        }
      }

      const { error: e1 } = await db
        .from("meta_secrets")
        .update({ access_token: token, app_secret: secret, updated_at: new Date().toISOString() })
        .eq("id", 1);
      if (e1) throw new Error(`Base de datos: ${e1.message}`);
      const { error: e2 } = await db
        .from("meta_settings")
        .update({
          waba_id: data.waba_id,
          waba_name: waba.name ?? null,
          phone_number_id: phone.id,
          phone_display: phone.display_phone_number,
          ad_account_id: adAccount,
          credentials_ok: true,
          subscribed: true,
          last_error: null,
          last_validated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (e2) throw new Error(`Base de datos: ${e2.message}`);
      return { ok: true, error: null, steps };
    } catch (e) {
      const msg = e instanceof GraphError || e instanceof Error ? e.message : String(e);
      return fail(msg);
    }
  });

export const listCampaigns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context);
    const { graph } = await import("./meta.server");
    const s = await loadSettings();
    const sec = await loadSecrets();
    if (!s.ad_account_id) return { campaigns: [], error: "No hay cuenta publicitaria configurada." };
    if (!sec.access_token) return { campaigns: [], error: "Falta el access token." };
    try {
      const r = await graph<{
        data: { id: string; name: string; status: string; effective_status: string; objective?: string; daily_budget?: string }[];
      }>(`/${s.ad_account_id}/campaigns`, sec.access_token, {
        query: { fields: "id,name,status,effective_status,objective,daily_budget", limit: "100" },
      });
      return { campaigns: r.data.map((c) => ({ ...c, objective: c.objective ?? null, daily_budget: c.daily_budget ?? null })), error: null };
    } catch (e) {
      return { campaigns: [], error: e instanceof Error ? e.message : String(e) };
    }
  });

export const sendReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ wa_id: z.string().regex(/^\d{6,20}$/), text: z.string().trim().min(1).max(4096) }).parse(d))
  .handler(async ({ context, data }) => {
    await assertOwner(context);
    const { graph, windowOpen } = await import("./meta.server");
    const db = await admin();
    const s = await loadSettings();
    const sec = await loadSecrets();
    if (!s.phone_number_id || !sec.access_token) return { ok: false, error: "WhatsApp no está conectado." };
    const { data: c } = await db.from("wa_contacts").select("last_inbound_at").eq("wa_id", data.wa_id).maybeSingle();
    if (!windowOpen(c?.last_inbound_at ?? null))
      return { ok: false, error: "La ventana de servicio de 24 h está cerrada: solo se puede enviar una plantilla aprobada." };
    try {
      const r = await graph<{ messages?: { id: string }[] }>(`/${s.phone_number_id}/messages`, sec.access_token, {
        method: "POST",
        body: { messaging_product: "whatsapp", recipient_type: "individual", to: data.wa_id, type: "text", text: { body: data.text } },
      });
      const wamid = r.messages?.[0]?.id ?? null;
      const now = new Date().toISOString();
      await db.from("wa_messages").insert({ wamid, wa_id: data.wa_id, direction: "out", body: data.text, sent_at: now, status: "accepted" });
      await db.from("wa_contacts").update({ last_message_at: now, last_preview: data.text.slice(0, 120) }).eq("wa_id", data.wa_id);
      return { ok: true, error: null };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await db.from("wa_messages").insert({ wa_id: data.wa_id, direction: "out", body: data.text, status: "failed", error: msg });
      return { ok: false, error: msg };
    }
  });
