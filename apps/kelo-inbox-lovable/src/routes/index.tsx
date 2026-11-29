import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useOwnerSession } from "@/hooks/use-owner-session";
import { supabase } from "@/integrations/supabase/client";
import { Login } from "@/components/kelo/Login";
import { Inbox } from "@/components/kelo/Inbox";
import { Connections } from "@/components/kelo/Connections";
import { Campaigns } from "@/components/kelo/Campaigns";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KELO Inbox" },
      { name: "description", content: "Bandeja privada de WhatsApp Cloud API y Meta Ads." },
      { property: "og:title", content: "KELO Inbox" },
      { property: "og:description", content: "Bandeja privada de WhatsApp Cloud API y Meta Ads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Index,
});

type Tab = "inbox" | "campaigns" | "connections";

function Index() {
  const s = useOwnerSession();
  const [tab, setTab] = useState<Tab>("inbox");
  if (s.status === "loading") return <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">Cargando…</div>;
  if (s.status === "signed_out") return <Login />;
  if (s.status === "denied")
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-semibold">Acceso denegado</p>
        <p className="text-sm text-muted-foreground">{s.email} no es el propietario verificado.</p>
        <button className="text-sm text-primary underline" onClick={() => void supabase.auth.signOut()}>Cerrar sesión</button>
      </div>
    );
  return (
    <div className="mx-auto min-h-dvh max-w-md pb-16">
      {tab === "inbox" && <Inbox />}
      {tab === "campaigns" && <Campaigns />}
      {tab === "connections" && <Connections />}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid h-16 max-w-md grid-cols-3">
          {([["inbox", "Bandeja"], ["campaigns", "Campañas"], ["connections", "Conexiones"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`text-sm font-medium ${tab === k ? "text-primary" : "text-muted-foreground"}`}>{l}</button>
          ))}
        </div>
      </nav>
    </div>
  );
}
