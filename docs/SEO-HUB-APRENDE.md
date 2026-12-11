# KELO Aprende — hub SEO de lecciones (`site/aprende/`)

Guía rápida (60 segundos): sección pública e indexable de lecciones
gratuitas de inglés para latinos. Cada página responde UNA búsqueda
larga en español (ej. «qué decir en una entrevista de trabajo en
inglés»), con la respuesta en las primeras líneas, frases EN/ES con
pronunciación escrita, enlace al video de Instagram/YouTube y enlaces
internos entre lecciones. Objetivo: aparecer en Google/Bing y en
respuestas de IA, y llevar al lector al libro gratis («Comenta 100»)
y a la comunidad. Valor: adquisición orgánica sin gasto en anuncios;
KPI: páginas indexadas y clics desde buscadores (Search Console).
Constitución: lecciones 100% gratuitas, coherente con Academy ≥80%
gratis; no toca login, pagos ni superficies existentes.

- Entrada: `site/aprende/index.html` (hub) + 10 lecciones en
  `site/aprende/<slug>/index.html`, estilo en `aprende.css`.
- SEO: title/meta/OG/canonical por página, schema.org
  LearningResource + FAQPage + BreadcrumbList, `site/sitemap.xml` y
  `site/robots.txt`. URLs: https://kelffren.github.io/KeloSoftware/aprende/
- Añadir una lección: copiar una carpeta, cambiar título/respuesta/
  frases/video y añadir la URL al sitemap. Sin build ni dependencias.
- Pendiente del fundador: verificar el sitio en Google Search Console
  y Bing Webmaster Tools y enviar el sitemap (ver PR).
- Prueba local: servir `site/` con cualquier servidor estático y abrir
  `/aprende/`; validar enlaces internos y JSON-LD.
