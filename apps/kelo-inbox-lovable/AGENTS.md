## KELO Inbox Lovable

Cuando Kelo diga «Inbox Lovable», «KELO Inbox Lovable» o «el de Lovable», el destino es el proyecto Kelo Conversa Clara, ID `f9010378-c69e-4d38-a93d-68a309bc5de6`. Aplicación: https://kelo-conversa-clara.lovable.app. El código publicado se edita en ese proyecto. En kelffren/KeloSoftware, su copia se integra en `apps/kelo-inbox-lovable/`. La importación actual se sigue en la rama `integration/lovable-inbox-baseline` y en https://github.com/kelffren/KeloSoftware/pull/1.

Antes de escribir, verifica el ID del proyecto o la rama y la ruta de GitHub. Consulta el último commit y el estado del PR para incorporar cambios concurrentes. El agente de Seller Zero trabaja en la aplicación de la raíz. Si un cambio necesita tocar una ruta compartida, documenta el alcance en el PR antes de editarla. Registra la revisión de Lovable importada y la verificación realizada en cada entrega. La copia bajo KeloSoftware se actualiza por PR y carece de sincronización automática con Lovable.

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## KELO Inbox rules
- Meta webhook lives at src/routes/api/public/meta/webhook.ts (TanStack server route, no Edge Functions on this stack); GET checks verify token from DB, POST verifies X-Hub-Signature-256 over raw body.
- Meta secrets (access token, app secret) live in public.meta_secrets with no anon/authenticated grants; only service-role server code reads them and never returns them.
- Owner access is the SQL function public.is_owner() (verified owner email); every server function calls it via the user's client and every table's RLS uses it.
- Graph API version is pinned in src/lib/meta.server.ts (GRAPH constant) so it changes in one place.
