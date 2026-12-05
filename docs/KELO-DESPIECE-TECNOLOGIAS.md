# Despiece de «Tecnologías para Despiezar» (2026-12-05 UTC)
Inventario completo del laboratorio y qué se integró. Las copias del laboratorio se conservan (ver condiciones en [KELO-ACADEMY-SOURCES.md](KELO-ACADEMY-SOURCES.md)); el runtime no importa nada de esa carpeta.

| Tecnología | Licencia | Lenguaje | Estado | Pieza KELO / motivo |
|---|---|---|---|---|
| MeloTTS | MIT | Python | Integrado | Troceado de frases portado a `packages/kelo-voice` (salida idéntica al Python, prueba dorada). Motor completo vía `modules/kelo-ts`, enchufable con `createSynthesisProvider`. |
| OpenVoice | MIT | Python | Parcial | Ya en `modules/kelo-ts/engine.py` con consentimiento. Imágenes = diagramas, sin valor visual. |
| Euron Open LMS | MIT | TS/React | Integrado (visual) | Animaciones y curvas → `packages/kelo-motion`. Paleta no copiada (identidad KELO). Lógica ya en Academy. |
| Euron Multi-Tenant, Headless LMS, Mentingo, Paper LMS | MIT | TS/Go | Ya integrados | Lógica en Academy (fases 1–2). Sus animaciones son equivalentes (acordeón) o demo; sin recursos visuales con derechos verificados. |
| EmbedPDF | Apache-2.0 (paquetes) + otras | TS | Aplazado | Requiere dependencias npm y motor PDFium WASM grande; rompería el presupuesto de bundle si no se aísla. Próximo paso: visor PDF como capacidad perezosa propia. |
| pdfcraft-rust | MIT/Apache-2.0 | Rust/egui | Omitido | App de escritorio Rust sin encaje en la pila web. Sus 96 iconos son Lucide, ya disponibles vía `lucide-react`. |

## Integración en la oficina virtual
- `@kelo/motion`: `main.tsx` (CSS), `FloatingWindow.tsx` (pop-in), `tools/ToolSlot.tsx` (shimmer), `chat/ChatView.tsx` (slide-up).
- `@kelo/voice`: capacidades `office.voice.speak` y `office.voice.stop` (perezosas, permiso `office:audio`), botón «Escuchar» en cada mensaje del chat.

## Valor y límites
Sin gasto, proveedor ni servicio nuevo; voz del navegador gratuita. Beneficio: accesibilidad (lectura de mensajes), coherencia visual y piezas reutilizables por otros módulos. KPI: reutilización de paquetes, mensajes escuchados. Riesgo: disponibilidad de voces en español por dispositivo. Compatibilidad constitucional: función gratuita, código accesible, licencias MIT conservadas.
