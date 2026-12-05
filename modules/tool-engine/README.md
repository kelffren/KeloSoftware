# KELO Tool Engine — ejecución local opcional

El chat en Inicio → KELO AI → ••• → Herramientas ofrece dos herramientas nativas sin instalaciones: diseño SVG y documento Markdown. «Activar creación con IA» permite pedirlas en lenguaje natural; el modelo propone JSON, KELO valida y ejecuta una sola acción local, y entrega el archivo descargable. El chat normal sigue funcionando igual.

## Conectores

| Tecnología | Operación | Dependencia / evidencia |
|---|---|---|
| Pillow | poster_png, salida PNG | Python + Pillow. Probado por MCP. |
| FFmpeg | image_video, salida MP4 de una imagen local | FFmpeg en PATH. Probado por MCP. |
| Playwright | render_card, captura PNG de tarjeta de texto | Python + Playwright + Chromium. Código incluido; navegador pendiente. |
| Docling | document_markdown, local PDF/DOCX/PPTX a MD | Python + Docling + modelos locales; no probado. |
| Node-RED | read_flows, exportación local de flujos (solo lectura) | Node-RED local en 1880; no probado. |
| PyAutoGUI | desktop_screenshot, consentimiento explícito | Escritorio gráfico local + Python; no probado. |
| OpenVoice | synthesize_voice, síntesis WAV con autorización mediante KELO TS | KELO TS/OpenVoice V2/MeloTTS y checkpoints del propietario, CPU; no probado. |
| ComfyUI | queue_image, envía prompt a un workflow aprobado | ComfyUI local en 8188 y workflow API; devuelve ID, no afirma generar resultado; no probado. |
| GitHub MCP | get_file_contents (ejemplo) | Servidor oficial en modo lectura y token de mínimo privilegio; no probado. |
| OpenCut | conector MCP configurable; MP4 puede importarse manualmente | Sin API de automatización verificada; no implementada la edición automática. |

Los conectores se configuran **en el host donde corre el backend KELO**, no en el teléfono. Render no puede alcanzar el proceso local de Huawei sin un puente autenticado; no se abrió ningún puerto. El ejemplo no modifica configuración actual, no descarga repositorios, pesos ni dependencias y no habilita gastos. No instalar todos los paquetes de golpe; priorizar Pillow y FFmpeg en 8 GB.

## Arranque autoalojado (administrador)

1. Mantener el backend actual y su configuración privada de Supabase/baúl, incluido COMPUTER_OWNER_ID: solo el propietario autenticado puede usar conectores externos. Ejecutar en un entorno local autorizado. No exponer públicamente el backend local.
2. Instalar Python/Pillow y FFmpeg de fuentes oficiales si aún no están disponibles. Verificar rutas absolutas, usar un entorno virtual privado; instalar los demás individualmente.
3. Copiar `mcp.example.json` como configuración local privada fuera del repositorio; adaptar rutas ejecutables, habilitar solo herramientas realmente instaladas. Establecer `KELO_TOOL_MCP_CONFIG` en el entorno del backend con el JSON y `KELO_TOOL_WORKSPACE` como directorio de trabajo privado. Cada operación se ejecuta en un proceso aislado de sesión sin shell, pero **no es un sandbox del sistema operativo**; ejecutar con cuenta de bajo privilegio.
4. Para probar la conexión local por separado ejecutar `python modules/tool-engine/local_mcp.py pillow` y enviar JSON-RPC por stdin. La prueba `node --test tests/tool-engine.test.mjs` realiza negociación MCP y verifica PNG/MP4 automáticamente si ambas dependencias están instaladas.
5. En KELO AI → Herramientas seleccionar el conector y operación, introducir argumentos JSON (ejemplos abajo), pulsar Ejecutar. Los archivos opcionales quedan en el directorio local, no se transfieren al teléfono. El frontend público actual apunta al backend Render; para una instalación propia configurar el cliente API hacia su backend autorizado antes de probar la UI local.

Ejemplos: `poster_png {"title":"KELO","subtitle":"Oferta"}`; `image_video {"image":"kelo-...png","seconds":10}`; `render_card {"title":"KELO","text":"Mensaje"}`; `document_markdown {"file":"catalogo.pdf"}`; `desktop_screenshot {"confirmDesktop":true}`; `synthesize_voice {"text":"Bienvenido a KELO","language":"ES","reference":"voz-autorizada.wav","voiceConsent":true}`; `queue_image {"prompt":"Anillo sobre fondo neutro"}`; `read_flows {}`.

Para ComfyUI se requiere `KELO_TOOL_COMFY_WORKFLOW` (archivo JSON de API en workspace) y `KELO_TOOL_COMFY_TEXT_NODE` (nodo de texto aprobado). Para OpenVoice `KELO_TOOL_OPENVOICE_CHECKPOINTS` apunta a la raíz de checkpoints V2 (converter/ y base_speakers/); KELO_TOOL_OPENVOICE_MODELS apunta a los modelos locales de idiomas conforme a modules/kelo-ts/engine.py. No usar pesos no confiables. Docling necesita modelos previamente disponibles; modo offline configurado. Las operaciones sobre escritorio y voz son opcionales y requieren consentimiento. No existe un instalador automático, cola durable ni ejecución autónoma de conectores externos. Solo herramientas nativas se planifican mediante IA; externas se eligen y ejecutan de forma explícita.

Referencias: https://modelcontextprotocol.io/ ; https://github.com/github/github-mcp-server ; https://github.com/myshell-ai/OpenVoice ; https://github.com/Comfy-Org/ComfyUI ; https://github.com/OpenCut-app/OpenCut . No se redistribuye software de terceros ni se cambian sus licencias.
