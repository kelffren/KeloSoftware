# TURBO-ARCHITECTURE

Sin dependencias nuevas. Presupuesto adicional: 0.

- `site/sw.js` es la autoridad de staging, caché por SHA-256, rollback, desalojo y cuarentena. No cachea APIs.
- `site/pwa-update.js` registra el worker, coordina ventanas con BroadcastChannel y marca un arranque fallido tras dos cargas sin `load`.
- `site/core/turbo-runtime.js` aplica presupuesto, prefetch de una navegación y carga diferida de imágenes. No guarda CRM.
- `site/core/turbo-delta.js` fusiona por id y reconcilia completo cada 60 s o cuando el delta llena el límite. No borra en el acto.
- `site/core/turbo-queue.js` separa lecturas reintentables de mutaciones inciertas. Una mutación incierta queda en `needs_reconcile`.
- `site/core/turbo-session.js` propaga el cierre de sesión y no manda tokens por el canal.
- `site/core/turbo-diagnostics.js` exporta un JSON redactado solo para el admin.
- `scripts/turbo-guardian.mjs` bloquea Pages si el manifiesto no coincide con `site/`.
