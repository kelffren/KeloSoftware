import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getConnection, saveCredentials, startSetup } from "@/lib/meta.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

function Copy({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex gap-2">
      <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-2 text-xs">{value}</code>
      <Button type="button" size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); }}>
        {done ? "Copiado" : "Copiar"}
      </Button>
    </div>
  );
}

function Pill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${ok ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-primary" : "bg-muted-foreground/50"}`} />{label}
    </span>
  );
}

export function Connections() {
  const qc = useQueryClient();
  const get = useServerFn(getConnection);
  const setup = useServerFn(startSetup);
  const save = useServerFn(saveCredentials);
  const conn = useQuery({ queryKey: ["connection"], queryFn: () => get(), refetchInterval: 15000 });
  const [form, setForm] = useState({ access_token: "", app_secret: "", waba_id: "", phone_number_id: "", ad_account_id: "" });
  const [result, setResult] = useState<Awaited<ReturnType<typeof save>> | null>(null);
  const gen = useMutation({ mutationFn: (regenerate: boolean) => setup({ data: { regenerate } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["connection"] }) });
  const sv = useMutation({
    mutationFn: () => save({ data: {
      waba_id: form.waba_id || c?.waba_id || "",
      ...(form.access_token ? { access_token: form.access_token } : {}),
      ...(form.app_secret ? { app_secret: form.app_secret } : {}),
      phone_number_id: form.phone_number_id,
      ad_account_id: form.ad_account_id || c?.ad_account_id || "",
    } }),
    onSuccess: (r) => { setResult(r); if (r.ok) setForm((f) => ({ ...f, access_token: "", app_secret: "" })); void qc.invalidateQueries({ queryKey: ["connection"] }); },
    onError: (e) => setResult({ ok: false, error: e.message, steps: [] }),
  });
  const c = conn.data;
  return (
    <div className="space-y-4 px-4 py-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Conexiones</h1>
        <button className="text-xs text-muted-foreground underline" onClick={() => void supabase.auth.signOut()}>Cerrar sesión</button>
      </div>
      {conn.error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{conn.error.message}</p>}
      {c && (
        <>
          <section className="space-y-2 rounded-xl bg-card p-3 ring-1 ring-border">
            <div className="flex flex-wrap gap-1.5">
              <Pill ok={!!c.verify_token} label="Token generado" />
              <Pill ok={!!c.webhook_verified_at} label="Webhook verificado por Meta" />
              <Pill ok={c.credentials_ok} label="Credenciales válidas" />
              <Pill ok={c.subscribed} label="WABA suscrita" />
              <Pill ok={!!c.last_webhook_at} label="Eventos recibidos" />
            </div>
            <div className="text-xs text-muted-foreground">
              Mensajes guardados: {c.message_count}
              {c.last_webhook_at ? ` · Último evento: ${new Date(c.last_webhook_at).toLocaleString("es")}` : ""}
              {c.last_event && !c.last_event.accepted ? ` · Último rechazo: ${c.last_event.reason}` : ""}
            </div>
            {c.last_error && <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">Último error: {c.last_error}</p>}
          </section>

          <section className="space-y-2 rounded-xl bg-card p-3 ring-1 ring-border">
            <h2 className="font-semibold">1 · Webhook de Meta</h2>
            {!c.verify_token ? (
              <Button className="w-full" onClick={() => gen.mutate(false)} disabled={gen.isPending}>Iniciar configuración</Button>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">URL de devolución (callback URL):</p>
                <Copy value={c.urls.production} />
                <p className="text-xs text-muted-foreground">Token de verificación:</p>
                <Copy value={c.verify_token} />
                <button className="text-xs text-muted-foreground underline" onClick={() => { if (confirm("¿Regenerar? Tendrás que actualizarlo en Meta.")) gen.mutate(true); }}>Regenerar token</button>
              </>
            )}
            {gen.error && <p className="text-xs text-destructive">{gen.error.message}</p>}
          </section>

          <section className="space-y-2 rounded-xl bg-card p-3 ring-1 ring-border">
            <h2 className="font-semibold">2 · Credenciales privadas</h2>
            <p className="text-xs text-muted-foreground">Se guardan solo en el servidor y nunca se vuelven a mostrar. Deja vacío para conservar el valor guardado.</p>
            <Field label={`Access token${c.has_access_token ? " (guardado)" : ""}`} type="password" value={form.access_token} onChange={(v) => setForm({ ...form, access_token: v })} />
            <Field label={`App secret${c.has_app_secret ? " (guardado)" : ""}`} type="password" value={form.app_secret} onChange={(v) => setForm({ ...form, app_secret: v })} />
            <Field label="WABA ID" inputMode="numeric" value={form.waba_id} placeholder={c.waba_id ?? ""} onChange={(v) => setForm({ ...form, waba_id: v })} />
            <Field label="Phone number ID (opcional, se detecta)" inputMode="numeric" value={form.phone_number_id} placeholder={c.phone_number_id ?? ""} onChange={(v) => setForm({ ...form, phone_number_id: v })} />
            <Field label="Ad account ID (opcional)" value={form.ad_account_id} placeholder={c.ad_account_id ?? "act_…"} onChange={(v) => setForm({ ...form, ad_account_id: v })} />
            <Button className="w-full" disabled={sv.isPending || !(form.waba_id || c.waba_id)} onClick={() => sv.mutate()}>
              {sv.isPending ? "Validando con Meta…" : "Validar, guardar y suscribir"}
            </Button>
            {c.phone_display && <p className="text-xs">Número conectado: <b>{c.phone_display}</b>{c.waba_name ? ` · ${c.waba_name}` : ""}</p>}
            {result && (
              <div className={`space-y-1 rounded-md p-2 text-xs ${result.ok ? "bg-primary/10" : "bg-destructive/10"}`}>
                {result.steps.map((s) => <div key={s.step}>{s.ok ? "✓" : "✗"} {s.step}: {s.detail}</div>)}
                {result.error && <div className="font-medium text-destructive">{result.error}</div>}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Field(p: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; inputMode?: "numeric" }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium">{p.label}</span>
      <Input type={p.type ?? "text"} autoComplete="off" value={p.value} placeholder={p.placeholder} inputMode={p.inputMode} onChange={(e) => p.onChange(e.target.value)} className="h-10 text-base" />
    </label>
  );
}
