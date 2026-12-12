# KELO BLITZ SEO web — 8 lecciones + entidad + llms.txt + IndexNow

Guía rápida (60 segundos): ampliación aditiva del hub `site/aprende/`
(orden del fundador 2026-12-11 21:43 ET, skill «Necesidad de Atención»:
invisible = inaceptable, volumen con cabeza, todos los pisos, motores IA,
medir o no pasó). Cada página captura UNA búsqueda exacta en español con
volumen real (día libre, doctor, rentar, banco, farmacia, policía, escuela
de tus hijos, aumento), respuesta directa citable por IA en la primera
línea, keyword en título/H1, 5 frases EN/ES con pronunciación, error
típico, FAQ y schema LearningResource+FAQPage+BreadcrumbList. Enlaces
internos a los tres pisos: entidad (marca), hub (nicho «inglés para
latinos») y lecciones (genérico). CTA medible `/libro/?ref=web`.
Constitución: 100% gratis; no toca login ni superficies existentes
(la raíz `site/index.html` es login y no se tocó).

- Entidad: `site/aprende/que-es-kelo-academy/` con schema
  Organization/EducationalOrganization + FAQPage y `sameAs` a IG, YouTube,
  TikTok, Threads y Facebook oficiales. Nota: la página pilar del PR #297
  («mejor curso…», en borrador sin mergear) no se enlaza todavía; al
  mergearla, añadir su enlace desde la entidad y el hub.
- Motores IA: `site/llms.txt` (resumen + enlaces) y `robots.txt` con
  bienvenida explícita a GPTBot/ClaudeBot/PerplexityBot/Google-Extended.
- Sitemap: 22 URLs (13 anteriores + 9 nuevas con lastmod).
- KPI / criterio de indexación: a 72 h del merge, comprobar en Bing y
  Google `site:kelffren.github.io/KeloSoftware/aprende` (meta: 9/9 URLs
  nuevas indexadas) y clics `?ref=web` en el CRM del acortador; anotar en
  el tablero de posiciones. Lo que no se mide, no pasó.

## IndexNow (ping SOLO tras el merge)
La clave vive en `site/kelod881f39fa4a852af24f0a1b0ebd7.txt`; hasta mergear no está pública y no se
pinguea. Tras el merge y deploy de Pages, avisar a Bing/Yandex:

```bash
curl -s -X POST https://api.indexnow.org/indexnow \
  -H 'Content-Type: application/json' -d '{
  "host": "kelffren.github.io",
  "key": "kelod881f39fa4a852af24f0a1b0ebd7",
  "keyLocation": "https://kelffren.github.io/KeloSoftware/kelod881f39fa4a852af24f0a1b0ebd7.txt",
  "urlList": ["https://kelffren.github.io/KeloSoftware/aprende/",
              "https://kelffren.github.io/KeloSoftware/aprende/que-es-kelo-academy/"]
}'
```

Añadir el resto de URLs nuevas a `urlList` (máx. 10.000 por llamada).
Respuesta 200/202 = aceptado. La clave bajo `/KeloSoftware/` solo autoriza
URLs bajo ese prefijo, que es exactamente nuestro sitio.
