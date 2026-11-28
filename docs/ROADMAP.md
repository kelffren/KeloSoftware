# Roadmap KELO Software
1. Seller Zero WhatsApp: código inicial publicado; pendiente ejecutar, probar firma webhook, deduplicación, aislamiento por número, envío real y persistencia.
2. Despliegue HTTPS persistente y configuración Meta; piloto con un número, después tres bajo misma app.
3. Identidad multiusuario y aislamiento tenant (E01), eventos y auditoría (E02).
4. CRM e Inbox (E06), estados de entrega, plantillas, opt-out y medios.
5. Meta Ads lectura y atribución (E05); publicación solo con aprobación.
6. Integración tienda, pedidos, pagos y ledger conforme a documentos maestros.
No considerar completada ninguna fase sin pruebas. Ver [configuración inicial](INBOX-SETUP.md).

## Integración de la versión publicada
La revisión Lovable `bdec1c8bd4af961befbaf44c04ee8034b9865ef7` está importada en [apps/kelo-inbox-lovable](../apps/kelo-inbox-lovable/INTEGRACION.md). El piloto Seller Zero continúa en la raíz. Pendientes: compilación independiente y prueba de entrada y respuesta con un número autorizado de Meta. GitHub y Lovable aún requieren integración manual de cambios.
