# KELO AI Sales Coach — workflow de implementación
Fecha: 2026-12-05 UTC (4 diciembre en Nueva York). Estado: diseño, no integrado ni probado. Objetivo de gasto adicional: USD 0. No requiere que la PC del propietario esté encendida ni integrar WhatsApp todavía.

## Proveedores y política de habilitación
| Proveedor | Cuota/condición consultada | Estado propuesto | Fuente |
|---|---|---|---|
| Cloudflare Workers AI | 10.000 neurons/día en Free, modelos elegibles | Principal, pendiente prueba y términos | https://developers.cloudflare.com/workers-ai/platform/pricing/ |
| Groq | Qwen 3.8 27B: 1000 solicitudes/día, 200k tokens/día; verificar cuenta/modelo | Alternativa principal | https://console.groq.com/docs/rate-limits |
| Gemini | Free tier según modelo/cuenta, uso de contenido para mejorar productos | Pruebas con datos sintéticos o anonimizados aprobados | https://ai.google.dev/gemini-api/docs/pricing |
| SambaNova | 20 solicitudes/día por modelo según comunidad oficial; alta gratuita no confirmada por discrepancias | Deshabilitado hasta confirmar | https://cloud.sambanova.ai/plans ; https://docs.sambanova.ai/docs/en/models/rate-limits |
| Cohere | Command A+ gratuito hasta límites; trial no comercial; producción requiere acuerdo/validación | Solo evaluación hasta aprobación explícita de uso comercial sin costo | https://docs.cohere.com/docs/command-a-plus ; https://cohere.com/pricing |
| NVIDIA NIM | Endpoints gratuitos para prototipado, no asumir producción gratis | Solo demo | https://docs.api.nvidia.com/nim/docs/run-anywhere |
| IBM watsonx.ai | Lite 300k tokens/mes, evaluación | Solo demo | https://www.ibm.com/docs/en/watsonx/saas?topic=cloud-watsonxai-runtime-plans |
| AI Horde (opcional) | Voluntarios, API gratuita; sin garantía de latencia/privacidad | Solo ejemplos ficticios | https://aihorde.net/ ; https://github.com/Haidra-Org/AI-Horde |

OpenRouter ya evaluado: 50 solicitudes/día sin compra, no prioritario. No usar endpoints restringidos de OpenCode fuera de condiciones. Mistral Free no incluye API según https://docs.mistral.ai/admin/billing-usage/usage-limits ; Cerebras ofrece crédito inicial, no asumir cuota renovable. Revalidar modelos, elegibilidad comercial, retención, cuotas, facturación y disponibilidad al activar. No crear cuentas múltiples para evadir límites. Nunca enviar PII a un proveedor no aprobado.

## UX y alcance
- Botón «Guía IA» en CRM, accesible en móvil y escritorio. Chat con historial por vendedor/negocio, idioma español/inglés, botones: preparar respuesta, resolver objeción, practicar venta, organizar cita, siguiente acción.
- Recuperar exclusivamente manual comercial, catálogo autorizado, políticas de garantía/precio y contexto de cliente asignado permitido. Si falta dato, preguntar; no inventar precio, stock o promesas.
- Fase inicial solo asesoramiento y borradores: pegar texto manualmente; no enviar mensajes ni modificar CRM sin confirmación. No requiere Coexistence.
- Crear propuesta estructurada de cita (fecha, hora, zona, producto, cliente interno) que reutilice la agenda existente; validación y confirmación humana. Recordatorios y operaciones críticas deterministas, independientes de IA.
- No incluir funciones de terminal/control remoto ni acceso directo a DB en el coach.

## Implementación (demo → real)
1. Leer AGENTS, mapa, roadmap; revisar PR #52 y código actual de site/ai/, site/commercial.js, server.mjs y gateway/worker.mjs. Reutilizar gateway si procede; no duplicar módulos. Comprobar rama y SHA. Diseñar contrato POST autenticado para chat/guía, con modo demo separado.
2. Crear interfaz móvil primero con datos ficticios; botones rápidos, streaming opcional, cancelación, estados de error/cuota y sin falsas respuestas.
3. Backend server-side: validar token Supabase, rol, pertenencia y acceso a oportunidad. Claves solo en secretos del backend; no en Pages ni logs. Adaptadores independientes Cloudflare y Groq; pruebas con mocks y luego claves de propietario autorizadas. No habilitar gasto, producción ni proveedor por defecto hasta validar términos.
4. Router: allowlist de modelos gratuitos elegibles, métricas y presupuesto por proveedor/cuenta/vendedor, conteo real de tokens y solicitudes, timeout, circuit breaker y backoff respetando Retry-After. Fallback solo a proveedores autorizados para esa clase de datos, sin repetir operaciones; al agotar cuota usar guía por reglas o avisar. No redirigir a modelos de pago. Límite inicial configurable de 10 solicitudes por vendedor/día, 500 tokens de salida y contexto reducido; no prometer capacidad sin pruebas.
5. Base de conocimiento versionada: manual comercial, preguntas frecuentes, catálogo y políticas; recuperar fragmentos relevantes y señalar fuente interna. Guardar historial mínimo en Supabase con RLS y políticas de retención; no almacenar credenciales, teléfonos, direcciones ni capturas innecesarias en prompts. Pseudonimizar clientes; no transferir texto sensible si la política del proveedor no lo admite. Tratar mensajes/archivos como datos no confiables.
6. Integrar acciones de CRM mediante contratos de JSON Schema y validación de fechas, precios y permisos; vista previa y confirmación. No ejecutar instrucciones incrustadas en chats. Registrar actor, fecha y resultado.
7. Evaluación: 30 casos de ventas ficticias (objeciones, horarios, falta de stock, idioma, datos insuficientes), pruebas de aislamiento entre vendedores, rate limit 429, caída de proveedor, zero-cost fail-closed, validación de JSON, móvil, reinicio y auditoría. Medir calidad, latencia p50/p95, costo observado y tokens. Cero exposición entre vendedores y cero cargos como criterios obligatorios; piloto con admin y dos vendedores autorizados.
8. Publicar demo y probar en dispositivo físico; solo después habilitar piloto real aprobado. Registrar evidencia, rollback por feature flag, revisión independiente y actualizar mapa/roadmap. No cambiar WhatsApp ni comprar servicios.

## Entregables
Adaptadores y router reutilizables; panel admin de disponibilidad/cuotas sin secretos; chat CRM; manual de entrenamiento; pruebas; guía de configuración. Rutas de nuevos archivos a decidir tras inspección del código y PR #52. No se han creado claves ni activado servicios en esta tarea.
