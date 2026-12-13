# Contrato Apps Script · correo de secuencia KELO

El servidor (Render) envía al mismo Apps Script de entrega de libros un POST
JSON nuevo. El script debe aceptar DOS tipos sin romper el actual:

## Tipo existente (no tocar)
```json
{"nombre":"Ana","correo":"ana@gmail.com","libro":"el-codigo-del-ingles","token":"..."}
```
→ correo de entrega del libro, como hoy.

## Tipo nuevo: secuencia de videos
```json
{
  "tipo": "secuencia",
  "correo": "ana@gmail.com",
  "nombre": "Ana",
  "asunto": "Ana, el mesero ya sabe que no sabes pedir",
  "cuerpoHtml": "<!doctype html>...correo ya compuesto...</html>",
  "cuerpoTexto": "Ana, te voy a decir la verdad sin adornos.\n...",
  "token": "<el mismo APPS_SCRIPT_TOKEN de siempre>"
}
```

Reglas para el script:
1. Validar `token` igual que hoy; si no coincide → `{"ok":false,"error":"token_invalido"}`.
2. Si `tipo === "secuencia"`: enviar con GmailApp/MailApp a `correo`, asunto
   `asunto` tal cual, cuerpo HTML `cuerpoHtml` y alternativa de texto
   `cuerpoTexto`, remitente visible «KELO Academy». No añadir emojis ni
   cambiar el asunto (regla anti-spam v2). El enlace de baja ya va dentro
   del cuerpo; no hace falta añadir nada.
3. Responder `{"ok":true}` si se envió; si Gmail lanza, `{"ok":false,"error":"<motivo corto>"}`.
   El servidor marca el envío como fallido y reintenta en la próxima ventana
   (máx. 3 intentos); nunca duplica un envío confirmado.
4. Cadencia del servidor: ventana 10:00–11:00 ET, máx. 80 correos/día,
   bajo el tope ~100/día de Gmail/Apps Script.

Ejemplo mínimo de rama en doPost:
```js
if (data.tipo === 'secuencia') {
  GmailApp.sendEmail(data.correo, data.asunto, data.cuerpoTexto, {
    htmlBody: data.cuerpoHtml, name: 'KELO Academy'});
  return json({ok:true});
}
```
