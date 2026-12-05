# KELO Auto Intelligence — mandato fundador 2026-12-05
Inversiones > Carros y Mercado de valores; categorías ampliables. Objetivo: eliminar investigación manual, no garantizar beneficios.
## Pipeline obligatorio
1. Ingerir diariamente inventarios públicos autorizados del sheriff NYC y condados cercanos, GovDeals, Municibid y otras fuentes. Preferir API/feed; scraping solo permitido por términos, robots y límites, sin eludir controles. Guardar URL, fecha, lote, VIN, puja inicial/actual/final cuando disponible, estado, ubicación y evidencia.
2. Recorrer cada VIN válido de 17 caracteres, normalizar y deduplicar. NHTSA vPIC identifica año/marca/modelo/versión; no prueba condición, título ni accidentes. Consultar fuentes autorizadas de historial, fotos, kilometraje, daños, título, gravámenes, recalls y descripción; marcar desconocidos, no inferir buen estado por ausencia de datos.
3. Comparar VIN entre eventos; distinguir republicado, no vendido confirmado, retirado y desconocido. No asumir descuento.
4. Buscar ventas históricas del mismo modelo/año/versión, kilometraje y condición comparable; separar puja de adjudicación, excluir no vendidos de estadísticas de venta; mostrar muestra, mediana, rango, fecha y fuentes. Ampliar comparables con etiqueta si escasos.
5. Estimar reventa local por comparables; distinguir precio anunciado de vendido. Calcular oferta máxima = reventa conservadora - reparaciones - transporte - impuestos - comisiones - reserva - beneficio objetivo. No recomendar como verificado sin evidencia suficiente; ordenar por condición documentada, margen conservador y confianza; inspección humana antes de compra. Sin pujas automáticas.
6. UI One Button First: buscar mejores oportunidades, filtros radio/presupuesto, ficha VIN, historial, enlaces y alertas. Separar demo/real. Mercado de valores inicialmente reservado, sin órdenes.
## Reutilización
Candidatos a verificar: GovAuctions MCP, BidProwl, UXSearch, MarketCheck, VIN MCP, GovDeals Auction Hunter. Revisar licencias, términos, endpoints, cuotas y permisos de redistribución antes de importar; no afirmar conexión ni licencia validada. NHTSA vPIC consulta pública implementada en panel, prueba red pendiente. Secretos en baúl/backend, nunca frontend. Cero gasto nuevo.
## Comercial
Usuario inicial fundador/revendedor; valor ahorro de horas y mejores decisiones. Hipótesis servicio gestionado opcional, sin cobros aprobados; edición funcional gratuita preservada. KPI cobertura VIN, precisión de estados, comparables válidos, tiempo ahorrado y margen realizado después de costes. Riesgos: datos incompletos, título, daños ocultos, licencias de datos y concesionario. Validar requisitos locales antes de reventa habitual.
## Estado
Panel estático y calculadora implementados, consulta VIN programada; sin prueba de red o despliegue. Scraper, histórico, ranking y mercado de valores pendientes. No presentar datos ficticios como reales.
