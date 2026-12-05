# KELO Social Intelligence — 2026-12-05 UTC

## Alcance ejecutado
- Herramienta autónoma estática: `site/social-intelligence/`, accesible desde Recursos. Sin nuevo servidor, cuenta, suscripción, SDK ni almacenamiento remoto.
- `engine.mjs`: funciones puras importEvidence/normalize/analyze/report, reutilizables desde JS en Node o navegador. CSV, JSON, JSONL y TXT; 5 MB por importación, 20.000 registros por sesión, 4.000 caracteres por registro. Deduplicación y enlaces HTTPS; no importa campos de identidad, aunque texto podría contener datos personales.
- `youtube.mjs`: conector oficial YouTube Data API v3 para vídeos públicos con clave aportada por usuario; paginación, respuestas, máximo 1.000 registros y 40 solicitudes por consulta, cancelación y resultado parcial. Clave solo temporal, nunca en informes. Cuotas externas sujetas a Google. No se ha utilizado una clave real.
- Interfaz: enlaces de descubrimiento, carga acumulativa de archivos autorizados de diferentes fuentes, filtros ES/EN, indicios y diferencia bruta, fuente individual, exportación JSON, borrado. Demo ficticia aislada de datos reales. No presenta testimonios como verificados; no inventa nombres de proveedores.
- El motor no hace inferencia con Groq ni controla la cuenta del usuario. El informe exportable puede utilizarse con KELO AI mediante una decisión consciente del usuario; no enviar datos de terceros automáticamente.

## Tecnologías investigadas y permisos
| Proyecto | Licencia informada upstream | Decisión |
|---|---|---|
| Zeeschuimer — https://github.com/digitalmethodsinitiative/zeeschuimer | MPL-2.0 | Enlace oficial, importar exportación permitida; TikTok posts/comentarios documentados. No se ejecutó ni probó en Huawei. |
| Piazza — https://github.com/Mic-Fundraiser/piazza | Verificar antes de copiar | Enlace oficial para Facebook/Instagram, solo recopilación autorizada. No se instaló. |
| Socai — https://github.com/socai-io/socai | Apache-2.0 | Referencia, no integrado; su demo no garantiza comentarios. |
| Jev Social — https://github.com/socai-io/jev-social | MIT | Referencia de agente acotado; provider y comentarios reales pendientes. |
| 4CAT — https://github.com/digitalmethodsinitiative/4cat | MPL-2.0 | Referencia de análisis, no requiere instalarlo para la base funcional. |
| fbgql — https://github.com/bsho5/fbgql | MIT | No integrar rutas privadas GraphQL; priorizar interfaces y permisos oficiales. |

Fuentes revisadas 2026-12-05: https://developers.google.com/youtube/v3/docs/commentThreads/list ; https://developers.google.com/youtube/v3/docs/comments/list ; https://developers.google.com/youtube/data/determine_quota_cost ; https://developers.tiktok.com/products/research-api/ (acceso no comercial); https://about.fb.com/news/2021/04/how-we-combat-scraping/ (permiso previo para automatizar). Investigación académica que declara uso de Zeeschuimer para comentarios TikTok: https://doi.org/10.1080/1369118X.2026.2674878 . No se garantiza disponibilidad ni cobertura completa. No se copia código externo, no se ejecutan descargas, no se eluden CAPTCHAs, bloqueos ni límites.

## Pruebas / aceptación
- `node --test tests/social-intelligence.test.mjs`: 9/9 PASS local: CSV, JSONL anidado sintético, deduplicación, seguridad URL, ES/EN, importes ambiguos, filtro, API y respuestas con mock, error parcial. `node --check site/social-intelligence/app.mjs`: PASS.
- Intento Chromium/Playwright: bloqueado por binario no instalado en entorno local (wrapper existe, ejecutable no). Verificación visual/física y lectura de API real pendientes. No confundir los fixtures con comentarios reales.
- Próxima validación: en Huawei, obtener un archivo legítimo de cada plataforma, importar, comparar cobertura con los comentarios accesibles, verificar enlaces y marcar los casos manualmente. Si se autoriza API oficial y clave YouTube, consultar un vídeo real; no simular. Para TikTok/Meta, no activar recopilación automatizada sin permiso aplicable. El módulo funciona para importación manual aunque esa autorización falte.

## Negocio y constitución
Fundador/distribuidores: descubrir proveedores y oportunidades, ahorrar tiempo en lectura y evitar ofertas engañosas. Base local gratuita y exportable; valor indirecto en retención/activación, no ingreso directo comprobado ni cobros. Cero gasto nuevo autorizado, electricidad/conexión existentes; cuotas del proveedor no garantizadas. Riesgos: sesgo de ranking, precios falsos, condiciones de plataforma, datos personales, cambios de exports. KPI: tiempo a primera pista con fuente, % de enlaces comprobados, falsos positivos, cobertura por plataforma, coste por pista verificada. Diferencia bruta no es beneficio neto. Compatibilidad constitucional: mantener base gratuita, no vender datos, respetar licencias y no prometer rentabilidad.

## Evidencia añadida 2026-12-05 UTC
- CI dedicado: 9 pruebas de unidad y prueba funcional Chromium a 390px (demo separada, importación multicapa, enlaces, texto seguro, exportación y limpieza) PASS: https://github.com/kelffren/KeloSoftware/actions/runs/47523271570 . Se supera el bloqueo de navegador local mediante CI; no equivale a Huawei físico ni acceso social real.
- Motor ejecutado sobre cinco fragmentos públicos de Reddit recuperados mediante búsqueda web (no scraping directo): https://www.reddit.com/r/carflipping/comments/vdclru (E350 $2,500 → $6,500, diferencia bruta $4,000, respuesta Marketplace); https://www.reddit.com/r/askcarguys/comments/193pm56 (Sentra $800, venta desconocida); https://www.reddit.com/r/askcarguys/comments/1xnyzks/ (VW $500, tow yard, venta desconocida); https://www.reddit.com/r/carflipping/comments/1tcbbj4/ (Tacoma $4,700 → $6,500, tow yard); https://www.reddit.com/r/Justrolledintotheshop/comments/kp8sr8/ (Scout $700 → $4,200). Cinco pistas conservadas; una alcanza $4,000 brutos. Declaraciones no verificadas, no ganancias netas. Se prioriza investigar tow yards y Marketplace.
- CI general: Inbox PASS; modular smoke PASS, prueba de Turbo CRM falló esperando botón «Administrar vendedores» en ejecución inicial; no se alteró ese código ni se omitió el test. Ver PR #77.
