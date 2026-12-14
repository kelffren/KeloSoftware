# KELO Error Log — log de errores de todo el proyecto

Orden del fundador (2026-12-13): cuando pase algo, que se vea el error
específico y sea fácil de atacar. Capa aditiva y reversible por PR; no toca
el dock ni el contenido del curso.

## Cómo lo usa el fundador (un botón)
Abrir **errores.html** en el sitio (`/KeloSoftware/errores.html`): lista los
últimos errores de ese dispositivo en lenguaje claro, cada uno con su código
**KELO-ERR-XXXXXX**. Dictar ese código a Muse basta para localizarlo.
Botón «Copiar todo para Muse» pega el detalle técnico completo.

## Qué captura
`site/kelo-error-log.js`, cargado al inicio de las páginas de entrada
(Business OS, Meet, Academy, Global Rooms, intérprete, stream, Árbol de
Palabras, KeloLingo; el resto de páginas se suma añadiendo la misma etiqueta):
errores JS (`window.onerror`), promesas rechazadas, fallos HTTP/red de
`fetch` y recursos que no cargan. Cada error guarda fecha/hora ET, módulo,
pantalla, mensaje exacto, stack, URL, navegador, versión y contexto.
Cualquier módulo puede reportar a mano: `KELOError.registrar('mensaje','contexto')`.

## Privacidad
Nunca claves, contraseñas ni tokens: redacción automática en cliente y otra
vez en servidor (parámetros `token/clave/...`, `Bearer`, claves `ghp_/sk_`,
correos). Tope de tamaño y deduplicación de repetidos en 10 s.

## Servidor (OVH, cero tokens)
`scripts/error-log/errores-server.mjs` (Node sin dependencias, puerto 8091):
- `POST /errores` recibe y guarda JSONL en `/opt/kelo/errores/errores.jsonl`.
- `GET /errores/resumen?n=20` últimos errores en texto claro.
- `GET /errores/KELO-ERR-XXXXXX` busca el código dictado.
- `scripts/error-log/resumen-errores.sh [N|KELO-ERR-XXXXXX]` lo mismo sin red.
Para enviar al servidor, definir antes de cargar el script:
`window.KELO_ERROR_ENDPOINT='https://<dominio>/errores'` (pendiente dominio/HTTPS;
sin endpoint, el log vive en el dispositivo y se ve en errores.html).

## Prueba
`node scripts/error-log/prueba.mjs` con el servidor en el puerto 18091:
provoca errores en meet, curso y business-os, verifica códigos localizables
y secretos redactados. PASS 2026-12-13 (KELO-ERR-Z5XS11 / JX116W / 7Y2H75).

## Valor
Gratuito, sin servicio nuevo ni gasto. Valor indirecto: cada fallo que hoy
cuesta una sesión de caza se ataca con un código dictado; KPI: tiempo de
localización de regresiones y errores repetidos por módulo.
