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

Los conectores se configuran **en el host donde corre el backend KELO**, no en el teléfono. Para los tres conectores creativos ligeros existe ahora el puente saliente autenticado descrito abajo; los demás siguen siendo locales y opcionales. No se abrió ningún puerto. El ejemplo no modifica configuración actual, no descarga repositorios, pesos ni dependencias y no habilita gastos. No instalar todos los paquetes de golpe; priorizar Pillow y FFmpeg en 8 GB.

## Arranque autoalojado (administrador)

1. Mantener el backend actual y su configuración privada de Supabase/baúl, incluido COMPUTER_OWNER_ID: solo el propietario autenticado puede usar conectores externos. Ejecutar en un entorno local autorizado. No exponer públicamente el backend local.
2. Instalar Python/Pillow y FFmpeg de fuentes oficiales si aún no están disponibles. Verificar rutas absolutas, usar un entorno virtual privado; instalar los demás individualmente.
3. Copiar `mcp.example.json` como configuración local privada fuera del repositorio; adaptar rutas ejecutables, habilitar solo herramientas realmente instaladas. Establecer `KELO_TOOL_MCP_CONFIG` en el entorno del backend con el JSON y `KELO_TOOL_WORKSPACE` como directorio de trabajo privado. Cada operación se ejecuta en un proceso aislado de sesión sin shell, pero **no es un sandbox del sistema operativo**; ejecutar con cuenta de bajo privilegio.
4. Para probar la conexión local por separado ejecutar `python modules/tool-engine/local_mcp.py pillow` y enviar JSON-RPC por stdin. La prueba `node --test tests/tool-engine.test.mjs` realiza negociación MCP y verifica PNG/MP4 automáticamente si ambas dependencias están instaladas.
5. En KELO AI → Herramientas seleccionar el conector y operación, introducir argumentos JSON (ejemplos abajo), pulsar Ejecutar. Los archivos opcionales quedan en el directorio local, no se transfieren al teléfono. El frontend público actual apunta al backend Render; para una instalación propia configurar el cliente API hacia su backend autorizado antes de probar la UI local.

Ejemplos: `poster_png {"title":"KELO","subtitle":"Oferta"}`; `image_video {"image":"kelo-...png","seconds":10}`; `render_card {"title":"KELO","text":"Mensaje"}`; `document_markdown {"file":"catalogo.pdf"}`; `desktop_screenshot {"confirmDesktop":true}`; `synthesize_voice {"text":"Bienvenido a KELO","language":"ES","reference":"voz-autorizada.wav","voiceConsent":true}`; `queue_image {"prompt":"Anillo sobre fondo neutro"}`; `read_flows {}`.

Para ComfyUI se requiere `KELO_TOOL_COMFY_WORKFLOW` (archivo JSON de API en workspace) y `KELO_TOOL_COMFY_TEXT_NODE` (nodo de texto aprobado). Para OpenVoice `KELO_TOOL_OPENVOICE_CHECKPOINTS` apunta a la raíz de checkpoints V2 (converter/ y base_speakers/); KELO_TOOL_OPENVOICE_MODELS apunta a los modelos locales de idiomas conforme a modules/kelo-ts/engine.py. No usar pesos no confiables. Docling necesita modelos previamente disponibles; modo offline configurado. Las operaciones sobre escritorio y voz son opcionales y requieren consentimiento. No existe cola durable ni ejecución arbitraria. El modo creación puede planificar las herramientas nativas y las herramientas creativas autorizadas del trabajador conectado.

Referencias: https://modelcontextprotocol.io/ ; https://github.com/github/github-mcp-server ; https://github.com/myshell-ai/OpenVoice ; https://github.com/Comfy-Org/ComfyUI ; https://github.com/OpenCut-app/OpenCut . No se redistribuye software de terceros ni se cambian sus licencias.


## Puente Huawei / Windows (fase 2)
Desde KELO AI → Herramientas → Mi computadora, descarga KELO-Herramientas.zip, extrae sus archivos y abre KELO-Herramientas.cmd. El iniciador solicita consentimiento local, comprueba Python y ofrece instalar Pillow con autorización en un venv privado; FFmpeg y Chromium/Playwright son opcionales y no se instalan automáticamente. Reutiliza el XML DPAPI del agente de computadora ya emparejado (o el mismo token privado por entrada segura), sin publicar credenciales.
Mantén la ventana abierta. El trabajador hace polling HTTPS saliente al backend existente cada cinco segundos; no escucha puertos. El propietario autenticado puede crear PNG con Pillow, MP4 de una imagen generada previamente con FFmpeg, o tarjetas PNG con Playwright si Chromium existe. El modo creación en Groq también puede encolar estos trabajos. Los resultados se consultan o descargan en Herramientas. El archivo local queda en ~/KELO-Tools.
Se verifica el hash SHA-256 y el tipo de archivo al recibir fragmentos. Máximo 2 MiB por resultado, cuatro trabajos activos/pendientes, ocho recientes y hasta 15 minutos de retención; un trabajo a la vez, lease de 120 s. La cola reside en memoria de Render, se pierde al reiniciar y no reenvía trabajos inciertos. No usar para archivos privados arbitrarios. Solo propietario/credencial del equipo; las otras operaciones (voz, documentos, escritorio, ComfyUI, Node-RED, GitHub MCP, OpenCut) no se habilitan remotamente por esta fase.
Pruebas: HTTP real local Python→Node, PNG/MP4 reales e integridad; autorización y modelo simulado. Windows físico, despliegue autenticado y rendimiento de Huawei pendientes.

## Fase 3: una orden, dos herramientas
El trabajador actualizado anuncia `poster_pdf` si Pillow está disponible y `promo_video` si Pillow y FFmpeg están disponibles. El reel es un diseño de texto vertical 720×1280 con fundido inicial/final, de 1 a 10 s, sin generación de video IA. Ambos aceptan título (44) y subtítulo (72); el reel añade duración. No requiere imágenes previas. Descargar paquete desde Recursos o Mi computadora y extraer en la carpeta local. Se pueden cancelar trabajos en cola, no trabajos ya iniciados. Los fragmentos y el cierre se reintentan hasta tres veces para errores transitorios, sin repetir la generación. Se mantienen límite 2 MiB y retención efímera. Prueba HTTP local con ACK perdido, PNG/PDF/MP4 reales, FFprobe reel 720×1280/2 s, 25/25 PASS. Windows físico y producción autenticada pendientes.
