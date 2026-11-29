# Roadmap KELO Software
1. Seller Zero WhatsApp: código inicial publicado; pendiente ejecutar, probar firma webhook, deduplicación, aislamiento por número, envío real y persistencia.
   - Aislamiento visual al cambiar de número con un sondeo en vuelo: regresión reproducida y corregida. `node --test tests/inbox-account-switch.test.mjs` ejecuta el módulo real de la interfaz con DOM y API controlados. Sigue pendiente la prueba extremo a extremo con números reales.
2. Despliegue HTTPS persistente y configuración Meta; piloto con un número, después tres bajo misma app.
3. Identidad multiusuario y aislamiento tenant (E01), eventos y auditoría (E02).
4. CRM e Inbox (E06), estados de entrega, plantillas, opt-out y medios.
5. Meta Ads lectura y atribución (E05); publicación solo con aprobación.
6. Integración tienda, pedidos, pagos y ledger conforme a documentos maestros.
No considerar completada ninguna fase sin pruebas. Ver [configuración inicial](INBOX-SETUP.md).
