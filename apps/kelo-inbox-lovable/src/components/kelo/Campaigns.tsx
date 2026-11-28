import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCampaigns } from "@/lib/meta.functions";

export function Campaigns() {
  const list = useServerFn(listCampaigns);
  const q = useQuery({ queryKey: ["campaigns"], queryFn: () => list() });
  return (
    <div className="space-y-3 px-4 py-3">
      <h1 className="text-xl font-bold">Campañas <span className="text-xs font-normal text-muted-foreground">solo lectura</span></h1>
      {q.isLoading && <p className="text-sm text-muted-foreground">Consultando Meta…</p>}
      {q.error && <p className="text-sm text-destructive">{q.error.message}</p>}
      {q.data?.error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{q.data.error}</p>}
      {q.data && !q.data.error && q.data.campaigns.length === 0 && <p className="text-sm text-muted-foreground">La cuenta no tiene campañas.</p>}
      <ul className="space-y-2">
        {q.data?.campaigns.map((c) => (
          <li key={c.id} className="rounded-xl bg-card p-3 ring-1 ring-border">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <div className="truncate font-semibold">{c.name}</div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${c.effective_status === "ACTIVE" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>{c.effective_status}</span>
            </div>
            <div className="text-xs text-muted-foreground">ID {c.id}{c.objective ? ` · ${c.objective}` : ""}{c.daily_budget ? ` · Diario ${(Number(c.daily_budget) / 100).toFixed(2)}` : ""}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
