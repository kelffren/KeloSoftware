# Instalador local simplificado

La descarga de la tarjeta de agente nativo incluye `KELO-Instalar.cmd`,
`KELO-Comprobar.cmd` y `KELO-Preparar.ps1`. Pages genera tanto
`native-desktop/KELO-Instalador-Local.zip` como el enlace anterior
`native-desktop/KELO-Native-Server.zip` desde las mismas fuentes.

El script reutiliza el servidor local existente, verifica los avisos y
solicitudes de consentimiento, y obtiene el agente instalado o un instalador
descargado desde el portal autenticado. Comprueba su firma contra el certificado
local y su ServerID antes de usarlo. Los certificados y datos de inscripción
se leen en el PC: no se distribuyen con el ZIP público.

La reparación cambia únicamente el destino local a
`wss://127.0.0.1:8443/agent.ashx`, conserva las demás opciones y guarda una copia.
El servicio se inicia automáticamente; la comprobación exige una conexión del
proceso a ese destino y el registro del equipo en el grupo del servidor.
No se añaden reglas de firewall. Un agente sano no se reinstala ni reinicia.

En una instalación nueva hace falta crear primero el administrador y el grupo
en MeshCentral y descargar su agente. Esos pasos autenticados no se omiten.
Si hay agentes descargados para varios grupos, se pide resolver la ambigüedad.
El servidor debe permanecer activo; este paquete no cambia su arranque al
iniciar Windows ni configura conectividad desde otros dispositivos.

## Evidencia de 2026-12-04

- Equipo físico Windows: reparación IPv4, servicio automático, conexión y
  presencia en Mis Dispositivos confirmadas; propietario confirmó funcionamiento.
- Versión privada: repetición sin modificar configuración ni PID, PASS.
- Versión pública sin datos de inscripción: comprobación real del servicio,
  certificado, grupo y conexión, PASS con Windows PowerShell 5.1.
- Pruebas de lógica: opciones preservadas, idempotencia, corrección IPv4 y
  rechazo de destino externo, campos ausentes y duplicados, PASS.
- Instalación desde cero, arranque del servidor apagado, reinicio de Windows
  y rechazo de una sesión de control remoto: NO PROBADOS en esta intervención.

Los informes completos de la reparación permanecen en el PC. No se publican
nombres de equipo, rutas de perfil, identificadores del grupo ni registros.
