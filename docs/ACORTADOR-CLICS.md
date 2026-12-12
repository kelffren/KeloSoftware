# Acortador KELO con conteo de clics (/libro y /100)

Guía rápida: `kelffren.github.io/KeloSoftware/libro/` lleva al libro gratis y
`.../100/` a las lecciones. Cada visita manda un beacon a
`POST /links/click` del servidor Render, que guarda el clic en la tabla
`link_clicks` de Supabase (solo enlace, `?ref=` corto opcional, host del
referrer y fecha; sin IP ni datos personales). Valor: saber qué enlace y qué
red trae gente (KPI: clics por enlace y por ref); coste cero. Las lecciones y
el libro siguen gratis (constitución Academy ≥80% gratis).

## Ver los números (CRM)
`GET /api/links/clicks` en el servidor Render, con la misma sesión admin del
CRM o `Authorization: Bearer <ADMIN_KEY>`. Devuelve por enlace: total,
últimos 7 días y últimos 30 días. Ejemplo de uso por red:
`/libro/?ref=ig`, `/libro/?ref=fb`, `/100/?ref=tiktok`.

## Activación (fundador, 1 minuto)
Aplicar `supabase/migrations/20261211203000_link_clicks.sql` en el SQL editor
de Supabase. Hasta entonces el redirect funciona igual, el endpoint responde
`stored:false` y el conteo sale en cero con nota explicativa.
