import { createFileRoute } from "@tanstack/react-router";

type Json = Record<string, unknown>;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function bodyOf(m: Json): string {
  const t = m["type"] as string;
  const part = (m[t] ?? {}) as Json;
  if (t === "text") return String(part["body"] ?? "");
  if (t === "button") return String(part["text"] ?? "");
  if (t === "interactive") {
    const r = (part["button_reply"] ?? part["list_reply"] ?? {}) as Json;
    return String(r["title"] ?? "[interactivo]");
  }
  if (typeof part["caption"] === "string") return `[${t}] ${part["caption"]}`;
  return `[${t}]`;
}

export const Route = createFileRoute("/api/public/meta/webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const mode = url.searchParams.get("hub.mode");
        const token = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge");
        if (mode !== "subscribe" || !token || !challenge || challenge.length > 200) return new Response("Forbidden", { status: 403 });
        const db = await admin();
        const { data } = await db.from("meta_settings").select("verify_token").eq("id", 1).single();
        const { safeEqual } = await import("@/lib/meta.server");
        if (!data?.verify_token || !safeEqual(data.verify_token, token)) return new Response("Forbidden", { status: 403 });
        await db.from("meta_settings").update({ webhook_verified_at: new Date().toISOString() }).eq("id", 1);
        return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
      },
      POST: async ({ request }) => {
        const raw = await request.text();
        if (raw.length > 2_000_000) return new Response("Too large", { status: 413 });
        const { hmacSha256Hex, safeEqual } = await import("@/lib/meta.server");
        const db = await admin();
        const { data: sec } = await db.from("meta_secrets").select("app_secret").eq("id", 1).single();
        const { data: s } = await db.from("meta_settings").select("waba_id, phone_number_id").eq("id", 1).single();
        if (!sec?.app_secret) return new Response("Not configured", { status: 403 });
        const header = request.headers.get("x-hub-signature-256") ?? "";
        const expected = "sha256=" + (await hmacSha256Hex(sec.app_secret, raw));
        if (!safeEqual(header, expected)) {
          await db.from("webhook_events").insert({ accepted: false, reason: "Firma HMAC inválida" });
          return new Response("Invalid signature", { status: 401 });
        }
        let payload: Json;
        try {
          payload = JSON.parse(raw) as Json;
        } catch {
          return new Response("Bad JSON", { status: 400 });
        }
        const now = new Date().toISOString();
        let accepted = 0;
        let rejected = 0;
        for (const entry of (payload["entry"] as Json[] | undefined) ?? []) {
          if (s?.waba_id && entry["id"] !== s.waba_id) { rejected++; continue; }
          for (const change of (entry["changes"] as Json[] | undefined) ?? []) {
            const v = (change["value"] ?? {}) as Json;
            const meta = (v["metadata"] ?? {}) as Json;
            if (s?.phone_number_id && meta["phone_number_id"] !== s.phone_number_id) { rejected++; continue; }
            const names = new Map<string, string>();
            for (const c of (v["contacts"] as Json[] | undefined) ?? []) {
              const p = (c["profile"] ?? {}) as Json;
              if (typeof c["wa_id"] === "string" && typeof p["name"] === "string") names.set(c["wa_id"], p["name"]);
            }
            for (const m of (v["messages"] as Json[] | undefined) ?? []) {
              const from = String(m["from"] ?? "");
              const wamid = String(m["id"] ?? "");
              if (!from || !wamid) continue;
              const sentAt = m["timestamp"] ? new Date(Number(m["timestamp"]) * 1000).toISOString() : now;
              const referral = (m["referral"] as Json | undefined) ?? null;
              const text = bodyOf(m);
              const { data: ins, error } = await db
                .from("wa_messages")
                .upsert(
                  { wamid, wa_id: from, direction: "in", msg_type: String(m["type"] ?? "text"), body: text, contact_name: names.get(from) ?? null, sent_at: sentAt, referral: referral as never },
                  { onConflict: "wamid", ignoreDuplicates: true },
                )
                .select("id");
              if (error) return new Response("DB error", { status: 500 });
              if (!ins || ins.length === 0) continue; // duplicate
              accepted++;
              const { data: prev } = await db.from("wa_contacts").select("unread, referral").eq("wa_id", from).maybeSingle();
              const { error: ce } = await db.from("wa_contacts").upsert({
                wa_id: from,
                name: names.get(from) ?? null,
                last_message_at: sentAt,
                last_inbound_at: sentAt,
                last_preview: text.slice(0, 120),
                referral: (referral ?? prev?.referral ?? null) as never,
                unread: (prev?.unread ?? 0) + 1,
              });
              if (ce) return new Response("DB error", { status: 500 });
            }
            for (const st of (v["statuses"] as Json[] | undefined) ?? []) {
              const errs = st["errors"] as Json[] | undefined;
              await db
                .from("wa_messages")
                .update({ status: String(st["status"] ?? ""), ...(errs?.[0] ? { error: String(errs[0]["title"] ?? errs[0]["message"] ?? "") } : {}) })
                .eq("wamid", String(st["id"] ?? ""));
            }
          }
        }
        await db.from("webhook_events").insert({
          accepted: rejected === 0,
          reason: rejected ? `${rejected} cambio(s) de otra WABA/teléfono ignorados` : `${accepted} mensaje(s) nuevos`,
          payload: payload as never,
        });
        await db.from("meta_settings").update({ last_webhook_at: now }).eq("id", 1);
        return new Response("ok", { status: 200 });
      },
    },
  },
});
