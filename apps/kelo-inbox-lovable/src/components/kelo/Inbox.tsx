import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { sendReply } from "@/lib/meta.functions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const DAY = 86_400_000;
const fmt = (d: string) => new Date(d).toLocaleString("es", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

type Referral = { headline?: string; source_id?: string; source_type?: string; source_url?: string; body?: string } | null;

export function Inbox() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const contacts = useQuery({
    queryKey: ["contacts", q],
    refetchInterval: 8000,
    queryFn: async () => {
      let ids: string[] | null = null;
      const term = q.trim().replace(/[%,()]/g, "");
      if (term) {
        const { data } = await supabase.from("wa_messages").select("wa_id").ilike("body", `%${term}%`).limit(200);
        ids = [...new Set((data ?? []).map((m) => m.wa_id))];
      }
      let query = supabase.from("wa_contacts").select("*").order("last_message_at", { ascending: false, nullsFirst: false }).limit(200);
      if (term) query = query.or(`name.ilike.%${term}%,wa_id.ilike.%${term}%${ids && ids.length ? `,wa_id.in.(${ids.join(",")})` : ""}`);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data;
    },
  });
  if (open) return <Chat waId={open} onBack={() => setOpen(null)} />;
  const list = contacts.data ?? [];
  const openWindows = list.filter((c) => c.last_inbound_at && Date.now() - new Date(c.last_inbound_at).getTime() < DAY).length;
  const fromAds = list.filter((c) => c.referral).length;
  return (
    <div>
      <div className="sticky top-0 z-10 space-y-2 bg-background/95 px-4 pb-2 pt-3 backdrop-blur">
        <h1 className="text-xl font-bold">Bandeja</h1>
        <div className="flex gap-2 text-xs">
          <Stat label="Chats" value={list.length} />
          <Stat label="Ventana 24 h" value={openWindows} />
          <Stat label="Desde anuncio" value={fromAds} />
        </div>
        <Input placeholder="Buscar nombre, número o texto" value={q} onChange={(e) => setQ(e.target.value)} className="h-10" />
      </div>
      {contacts.isLoading && <p className="p-4 text-sm text-muted-foreground">Cargando…</p>}
      {contacts.error && <p className="p-4 text-sm text-destructive">Error al cargar: {contacts.error.message}</p>}
      {!contacts.isLoading && list.length === 0 && (
        <p className="p-6 text-center text-sm text-muted-foreground">
          {q ? "Sin resultados." : "Aún no hay mensajes recibidos. Aparecerán aquí cuando WhatsApp los envíe al webhook."}
        </p>
      )}
      <ul className="divide-y">
        {list.map((c) => (
          <li key={c.wa_id}>
            <button className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2 px-4 py-3 text-left active:bg-accent" onClick={() => setOpen(c.wa_id)}>
              <div className="min-w-0">
                <div className="truncate font-semibold">{c.name ?? `+${c.wa_id}`}</div>
                <div className="truncate text-sm text-muted-foreground">{c.last_preview}</div>
                {c.referral ? <div className="mt-1 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">Anuncio</div> : null}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[11px] text-muted-foreground">{c.last_message_at ? fmt(c.last_message_at) : ""}</span>
                {c.unread > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">{c.unread}</span>}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex-1 rounded-lg bg-card px-2 py-1.5 shadow-xs ring-1 ring-border">
      <div className="text-base font-bold leading-tight">{value}</div>
      <div className="text-muted-foreground">{label}</div>
    </div>
  );
}

function Chat({ waId, onBack }: { waId: string; onBack: () => void }) {
  const qc = useQueryClient();
  const send = useServerFn(sendReply);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const contact = useQuery({
    queryKey: ["contact", waId],
    refetchInterval: 8000,
    queryFn: async () => {
      await supabase.from("wa_contacts").update({ unread: 0 }).eq("wa_id", waId);
      const { data, error } = await supabase.from("wa_contacts").select("*").eq("wa_id", waId).single();
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const msgs = useQuery({
    queryKey: ["messages", waId],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.from("wa_messages").select("*").eq("wa_id", waId).order("sent_at").limit(500);
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const m = useMutation({
    mutationFn: (t: string) => send({ data: { wa_id: waId, text: t } }),
    onSuccess: (r) => {
      if (r.ok) { setText(""); setErr(null); } else setErr(r.error);
      void qc.invalidateQueries({ queryKey: ["messages", waId] });
      void qc.invalidateQueries({ queryKey: ["contacts"] });
    },
    onError: (e) => setErr(e.message),
  });
  const c = contact.data;
  const left = c?.last_inbound_at ? DAY - (Date.now() - new Date(c.last_inbound_at).getTime()) : 0;
  const isOpen = left > 0;
  const ref = (c?.referral ?? null) as Referral;
  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-b px-2 py-2">
        <button onClick={onBack} className="px-2 text-2xl leading-none text-primary" aria-label="Volver">‹</button>
        <div className="min-w-0">
          <div className="truncate font-semibold">{c?.name ?? `+${waId}`}</div>
          <div className="text-[11px] text-muted-foreground">
            +{waId} · {isOpen ? `Ventana abierta ${Math.floor(left / 3_600_000)} h ${Math.floor((left % 3_600_000) / 60_000)} min` : "Ventana cerrada"}
          </div>
        </div>
      </div>
      {ref && (
        <div className="border-b bg-primary/5 px-4 py-2 text-xs">
          <span className="font-semibold text-primary">Llegó desde anuncio</span>
          {ref.headline ? ` · ${ref.headline}` : ""}
          {ref.source_id ? <span className="text-muted-foreground"> · ID {ref.source_id} ({ref.source_type ?? "ad"})</span> : null}
        </div>
      )}
      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {msgs.error && <p className="text-sm text-destructive">{msgs.error.message}</p>}
        {(msgs.data ?? []).map((x) => (
          <div key={x.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${x.direction === "out" ? "ml-auto bg-primary text-primary-foreground" : "bg-card ring-1 ring-border"}`}>
            <div className="whitespace-pre-wrap break-words">{x.body}</div>
            <div className={`mt-0.5 text-[10px] ${x.direction === "out" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
              {fmt(x.sent_at)}{x.direction === "out" && x.status ? ` · ${x.status}` : ""}
            </div>
            {x.error && <div className="mt-1 text-[11px] font-medium text-destructive-foreground/90 underline">{x.error}</div>}
          </div>
        ))}
      </div>
      {err && <p className="px-3 pb-1 text-xs text-destructive">{err}</p>}
      <form className="flex gap-2 border-t p-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) m.mutate(text); }}>
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!isOpen || m.isPending}
          placeholder={isOpen ? "Escribe una respuesta" : "Ventana de 24 h cerrada"}
          className="h-11 text-base"
        />
        <Button type="submit" className="h-11" disabled={!isOpen || m.isPending || !text.trim()}>Enviar</Button>
      </form>
    </div>
  );
}
