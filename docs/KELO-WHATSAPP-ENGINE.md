# KELO WhatsApp Engine

Estado de esta entrega: el flujo de Embedded Signup ya no espera `phone_number_id` y `waba_id` a la vez. Coexistencia **no está verificada con un teléfono real**.

## Qué hace el código

1. El administrador pulsa **Conectar WhatsApp Business**.
2. El servidor crea una sesión de 10 minutos ligada a ese administrador.
3. El SDK oficial de Meta se abre con `featureType: whatsapp_business_app_onboarding` y `sessionInfoVersion: 3`.
4. El código OAuth se intercambia en cuanto llega, aunque el WABA todavía no haya llegado.
5. El evento `FINISH` o `FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING` puede llegar antes o después. Coexistencia oficial puede traer solo `waba_id`.
6. Si falta el teléfono, Graph lista `/{waba-id}/phone_numbers` con paginación. Un número elegible sigue. Varios exigen selector. Cero no elige ninguno y no toca el número del teléfono.
7. Se suscribe `/{waba-id}/subscribed_apps`. No hay llamada a `register` ni `deregister`.
8. Coexistencia solo queda `confirmed` si Graph devuelve `is_on_biz_app=true` y `platform_type=CLOUD_API`.
9. El token se guarda cifrado. El formato anterior (AES-256-GCM, clave SHA-256 de `ADMIN_KEY`, sin prefijo) sigue abriéndose. Si existe `WHATSAPP_DATA_KEY`, los tokens nuevos usan prefijo `v2.`.
10. El webhook valida `X-Hub-Signature-256` sobre el cuerpo crudo antes de leer JSON. Procesa `messages`, `smb_message_echoes`, `history`, `smb_app_state_sync` y `account_update`. Un mensaje se inserta antes del 200. Si las columnas nuevas no existen, reintenta la fila antigua `account,id,peer,body,direction,ts`.

## Dónde está el botón

- Servidor Express, misma origen: [public/index.html](../public/index.html). Aquí el intercambio sí puede completarse.
- GitHub Pages: [site/index.html](../site/index.html), botón **Conectar WhatsApp Business**. La URL pública de Render no está en el repositorio. [site/inbox-origin.json](../site/inbox-origin.json) está vacío a propósito. Con origen vacío el botón explica el bloqueo y no marca la cuenta como conectada.

## Variables

`ADMIN_KEY`, `APP_SECRET`, `VERIFY_TOKEN`, `META_VERSION`, `META_APP_ID`, `META_SIGNUP_CONFIG_ID`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`. Opcional: `WHATSAPP_DATA_KEY`.

Ningún secreto entra al sitio estático. El navegador solo recibe `appId`, `configId` y la versión, después de autenticarse.

## Autorización

Embedded Signup acepta `Bearer ADMIN_KEY` o un JWT de Supabase con `app_metadata.kelo_admin=true`. Un vendedor recibe 403. El resto de `/api` de la bandeja sigue exigiendo `ADMIN_KEY`.

## Datos

Migración aditiva: [supabase/migrations/20261130031500_whatsapp_engine.sql](../supabase/migrations/20261130031500_whatsapp_engine.sql). No se aplicó desde este entorno: no hay credencial de Supabase aquí. Sin esa migración, los mensajes siguen guardándose en las columnas viejas y las sesiones viven solo en la memoria del proceso.

## Matriz

| Función | Estado |
|---|---|
| Auditoría del código en main | IMPLEMENTADA Y VERIFICADA en el árbol local |
| Intercambio inmediato del código | IMPLEMENTADA Y VERIFICADA con pruebas de nodo, sin Meta real |
| Resolver ausencia de Phone Number ID | IMPLEMENTADA Y VERIFICADA con pruebas de nodo |
| No elegir el primer número si hay varios | IMPLEMENTADA Y VERIFICADA con pruebas de nodo |
| No llamar register/deregister | IMPLEMENTADA Y VERIFICADA con pruebas de nodo |
| Clasificar coexistencia por Graph | IMPLEMENTADA Y VERIFICADA con fixtures, no con la cuenta del propietario |
| Ecos `smb_message_echoes` | IMPLEMENTADA Y VERIFICADA con fixtures |
| Firma del webhook | IMPLEMENTADA Y VERIFICADA con HMAC local |
| Envío Cloud API ya existente | PARCIAL: se conservó la ruta; no hubo envío real |
| Botón en GitHub Pages | PARCIAL: visible, bloqueado porque no hay URL de Render |
| Botón en el servidor Express | IMPLEMENTADA SIN PRUEBA REAL |
| Persistencia de sesiones tras reinicio | PARCIAL hasta aplicar el SQL |
| Sincronización de contactos e historial | IMPLEMENTADA SIN PRUEBA REAL; solo si Graph confirma coexistencia y no se pidió antes |
| Prueba real de ida y vuelta en el teléfono | PENDIENTE |
| URL de Render, webhook de Meta y modo de la app | BLOQUEADA EXTERNAMENTE |
| Atribución de anuncios y ROAS | PENDIENTE; solo se conserva `referral` confirmado |

## Prueba del propietario

No se ejecutó. Hace falta:

1. Aplicar la migración en el proyecto Supabase existente.
2. Confirmar en Render, sin pegar secretos en el chat: `META_APP_ID`, `META_SIGNUP_CONFIG_ID`, `APP_SECRET`, `VERIFY_TOKEN`, `ADMIN_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.
3. En Meta, callback `https://<servicio-render>/webhook`, campo de verificación igual a `VERIFY_TOKEN`, suscripción a `messages`, `smb_message_echoes`, `smb_app_state_sync`, `history` y `account_update`.
4. Escribir el origen `https://<servicio-render>` en `site/inbox-origin.json` y volver a publicar Pages. Hasta entonces el botón de Pages debe seguir diciendo que falta la URL.
5. Entrar como administrador, pulsar **Conectar WhatsApp Business**, elegir el número que ya está en el teléfono y no aceptar ninguna pantalla que pida dar de baja o borrar la cuenta.
6. Probar: un cliente escribe, se ve en el teléfono y en KELO; la respuesta del teléfono aparece en KELO; la respuesta desde KELO llega al cliente; no hay duplicados; el número sigue en el teléfono.

## Rollback

Revertir el commit de este motor. Las columnas nuevas son opcionales y pueden quedarse. No hay deregistro que deshacer.

## Licencia de referencias

Pocha, Eccos, Bellopushon y Vobase se usaron como comportamiento documentado. No se copió su código. La autoridad del flujo de coexistencia es la documentación de Embedded Signup de Meta para usuarios de la app de WhatsApp Business.
