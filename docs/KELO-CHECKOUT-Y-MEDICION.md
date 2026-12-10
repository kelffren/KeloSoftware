# KELO Academy — Checkout y medición de «Inglés para Ganar Más»

**Guía rápida (60 segundos).** Pedido del fundador (2026-12-10): «empieza por el checkout y la
medición». Esta es la pieza que convierte la oferta ($1 por 7 días, luego $30/mes) en algo
medible y, cuando el fundador pegue su enlace de pago, cobrable. Tres partes:

1. **Medición** — `site/academy/funnel-events.mjs` anota los 6 pasos de la venta (vieron la
   oferta → pulsaron empezar → dejaron datos → empezaron la prueba → pagaron $30 → cancelaron)
   con fecha, sesión anónima y origen (utm/campaña/video), en la cola local `kelo-embudo-v1`.
   El panel legible está en `site/academy/medicion/` (hoy / total / «de cada 100…»).
   `site/academy/funnel-sync.mjs` sube la cola a Supabase si la tabla existe (ver §4).
2. **Checkout** — `site/academy/checkout/` (pantalla con el desglose cristalino, retorno de
   éxito verificado y página de «sin cargo»). El interruptor único es `CHECKOUT_URL` en
   `site/academy/checkout-config.mjs`: **vacío = pago apagado y la web lo dice**; con el
   enlace del fundador = pago encendido. Nadie inventa enlaces ni claves.
3. **Retención de la prueba** — `trialReminder()` en funnel-events.mjs: la app muestra en su
   barra de avisos, en los días 5 y 6 de la prueba, «se cobran $30; cancela en 1 clic».

Comprador: el estudiante latino que llega de los reels/libros. Valor: sin medición no hay
forma de saber si la meta de suscriptores falla por vistas, por leads o por la prueba; sin
checkout verificado, el alta «de pago» de Mis cursos sería mentira. Coste: $0 (sin servicios
nuevos; Stripe cobra su comisión estándar solo cuando haya cobros, fuera de este PR).
KPI: las tasas del panel (vista→lead, lead→prueba, prueba→pago). Constitución: el curso
sigue accesible gratis mientras el pago no esté activo (la pantalla de checkout ofrece
empezar gratis); el 20% de pago no crece: es el mismo curso «Inglés para Ganar Más» de
siempre. Riesgo principal: confundir «entró al curso de pago» (fuente `paid` en Mis cursos,
que NO afirma cobro) con «pagó» (fuente `paid-verified`, solo desde el retorno verificado).

## 1. Auditoría previa (main `49d9113`, 2026-12-10) — qué había y qué faltaba

- **Ganar Más**: la portada (`ganar-mas-ui.mjs`) llama a `checkoutTarget()` de
  `ganar-mas-model.mjs`; `CHECKOUT_URL = ''` → el botón «$1» solo abre el curso y no cobra.
  Al entrar, `app.mjs` inscribe el curso en Mis cursos con fuente `paid` (significa «entró
  al curso de pago», documentado en my-courses.mjs; no es una compra).
- **Landing del producto** (`landing-engine/`): ya existía una hoja de checkout honesta
  (`checkout.mjs`: sin proveedor dice «El pago todavía no está activo» y nunca simula) y un
  `analytics.mjs` que anota eventos solo en `dataLayer`/`sessionStorage` (se pierden al
  cerrar y no alimentan ningún panel). La oferta canónica vive en
  `products/english/product.json` ($1/7 días → $30/mes, textos legales incluidos).
- **Biblioteca** (`site/kelobiblioteca/entrega.mjs` + `src/library/delivery.mjs`): la
  captación real de leads — validación, anti-spam, utm/campaña/video y consentimiento —
  guarda en el backend de Render (`/library-api/lead`) con respaldo de cola local +
  Supabase directo (`library_leads`, config pública en `site/core/seller-config.js`).
  Ese patrón (cola local + Supabase con clave pública) es el que reutiliza la medición.
- **Medición del embudo de pago: no existía.** Ningún conteo persistente de vistas de la
  oferta, clics, pruebas, pagos ni cancelaciones. Este PR la crea sin tocar lo anterior.

## 2. Cómo se verifica un pago (diseño)

La página `checkout/exito.html` solo activa la prueba si se cumplen DOS cosas
(`classifyReturn` en checkout-config.mjs): la URL trae `cs` con forma de id de sesión de
Stripe —lo sustituye el propio Stripe en el enlace de pago con `{CHECKOUT_SESSION_ID}`— y
este navegador guardó la intención al pulsar «Ir a pagar» hace menos de 24 h. Entonces:
anota `inicio_prueba` (una vez por sesión de pago), guarda el inicio de la prueba
(`kelo-prueba-v1`, base de los avisos 5/6) e inscribe en Mis cursos con `paid-verified`.
**Límite honesto:** la verificación definitiva de cada cobro (y los eventos `pago_30` del
día 7 en adelante) requiere el webhook del proveedor en un servidor; queda como paso
posterior a la activación. El evento `pago_30` ya existe en el módulo y el panel lo cuenta;
hoy solo podrá llegar de esa futura integración, nunca de un clic.

## 3. Activar el cobro real — lo único que falta (fundador, 2 pasos)

1. En Stripe: crear la suscripción «Inglés para Ganar Más» ($1 los primeros 7 días, luego
   $30/mes) y su Payment Link, con dirección de retorno al pagar:
   `https://kelffren.github.io/KeloSoftware/academy/checkout/exito.html?cs={CHECKOUT_SESSION_ID}`
2. Pegar ese enlace en `CHECKOUT_URL` de `site/academy/checkout-config.mjs` (un PR de una
   línea) — o pasarlo por el canal seguro habitual para que un agente lo pegue.
Opcional recomendado: aplicar la migración de §4 para que la medición se junte entre
aparatos. Sin ella, todo funciona igual en cada aparato por separado.
Pendiente documentado (no simulado): avisos día 5/6 por correo/WhatsApp (hoy el aviso es
dentro de la app, al abrirla) y webhook de Stripe para `pago_30`/cancelaciones reales.

## 4. Migración opcional de Supabase (tabla de la medición)

```sql
create table if not exists public.funnel_events (
  id text primary key,
  name text not null check (name in ('vista_oferta','clic_empezar','lead','inicio_prueba','pago_30','cancelacion')),
  at timestamptz not null,
  session text, source text, campaign text, video text,
  utm jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.funnel_events enable row level security;
-- La clave pública del sitio solo puede INSERTAR (igual que library_leads); nadie lee con ella.
create policy "funnel_events_insert_anon" on public.funnel_events
  for insert to anon with check (true);
```

## 5. Pruebas

`node --test tests/academy-funnel.test.mjs` (10 pruebas: etapas, saneamiento sin datos
personales, tasas, avisos días 5/6, checkout apagado por defecto, retorno verificado con
doble condición, fuente `paid-verified`). Sin regresión: `tests/academy-my-courses.test.mjs`
sigue en verde sobre los archivos de este PR. Cómo probar el panel: mergear, abrir
`academy/checkout/` (anota una vista), volver a `academy/medicion/` y ver el conteo de hoy.
