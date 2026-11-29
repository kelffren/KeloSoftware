import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { requestMagicLink } from "@/lib/meta.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Login() {
  const send = useServerFn(requestMagicLink);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "sending" | "sent" | "error"; msg?: string }>({ kind: "idle" });
  return (
    <div className="flex min-h-dvh flex-col justify-center px-6">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-8">
          <div className="text-3xl font-black tracking-tight">KELO<span className="text-primary">.</span></div>
          <p className="text-sm text-muted-foreground">Bandeja privada de WhatsApp y Meta Ads</p>
        </div>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setState({ kind: "sending" });
            const r = await send({ data: { email, redirectTo: window.location.origin } }).catch((err: unknown) => ({ ok: false, error: String(err) }));
            setState(r.ok ? { kind: "sent" } : { kind: "error", msg: r.error ?? "Error desconocido" });
          }}
        >
          <label className="text-xs font-medium text-muted-foreground" htmlFor="email">Email del propietario</label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base" />
          <Button type="submit" className="h-12 w-full text-base" disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Enviando…" : "Enviar enlace mágico"}
          </Button>
        </form>
        {state.kind === "sent" && <p className="mt-4 rounded-lg bg-accent p-3 text-sm">Revisa tu correo y abre el enlace para entrar.</p>}
        {state.kind === "error" && <p className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{state.msg}</p>}
      </div>
    </div>
  );
}
