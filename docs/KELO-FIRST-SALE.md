# KELO First Sale — investigación y piloto propuesto
Fecha: 2026-12-04 Nueva York. Estado: PROPUESTA / investigación documental; no implementación ni autorización de gastos. Objetivo: que un nuevo usuario tenga una oportunidad real de intentar su primera venta en 24 horas; no garantizar venta, ingresos, cobro ni empleo. Vincular [catálogo](KELO-FEATURE-CATALOG.md) F001, F002, F006, F011–F020, F021, F031, F038, F039, F073, F085, F086; [constitución](KELO-CONSTITUTION.md) y [monetización](KELO-MONETIZATION-PLAN.md).

## Hipótesis principal
Combinación de marketplace de ofertas existentes, vendedores formados y demanda preexistente. Priorizar leads entrantes de negocios aliados que ya cuentan con producto legítimo, capacidad y presupuesto. Alternativas: referidos consentidos/ventas a red de contactos, citas calificadas remuneradas y microservicios digitales de alcance claro. El capital del vendedor puede ser cero; el negocio sí incurre en costes de captación, cumplimiento y soporte. No cobrar al alumno por acceder a primera oportunidad ni premiar reclutamiento. Separar primera conversación, primera venta pagada, entrega, comisión devengada y cobro efectivo.

## Referencias consultadas
- Alex Hormozi, primeros cinco clientes: https://www.youtube.com/watch?v=w7g08dVTwaE ; https://www.youtube.com/watch?v=UR9dO1jZemE ; https://www.acquisition.com/training/leads . Enseña contactos conocidos, personalización, referencias, primera experiencia de bajo riesgo, feedback y cobro posterior; no atribuir garantías de resultados. Adaptación original: KELO entrega oferta validada y leads consentidos en vez de exigir crear producto. No copiar material protegido.
- Ofertas: https://www.acquisition.com/training/offers5 ; reducir espera, fricción y riesgo percibido con ofertas claras y verificables.
- Groupon: https://www.groupon.com/merchant/how-groupon-works/ y https://www.groupon.com/merchant/working-with-groupon/merchant-success-stories/ ; venta de vales y canje, comisiones y casos promocionales de proveedor (no evidencia independiente ni rendimiento del alumno).
- CommissionCrowd: https://www.commissioncrowd.com/listings/commission-only-sales-opportunities/opportunities/ ; oportunidades para agentes independientes, comisiones pactadas.
- Meta: https://business-auth.facebook.com/business/tools/lead-ads-messaging/overview ; anuncios con inicio de conversación WhatsApp, Messenger o Instagram. No asumir acceso de KELO ni costes gratuitos.
- FTC: https://search.ftc.gov/business-guidance/blog/2026/06/back-those-earnings-claims-other-lessons-ftcs-labor-task-force-work ; afirmaciones de ingresos requieren evidencia y resultados excepcionales no demuestran expectativa típica. https://search.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers ; divulgar relación comercial.
- Clasificación laboral: https://www.dol.gov/agencies/whd/flsa/misclassification ; revisar reglas federales, estatales y locales antes de decidir relación y remuneración; etiqueta de contratista no basta.

## Reutilización técnica (README/documentación; sin ejecutar ni auditar repos externos)
| Repositorio | Uso | Licencia declarada / decisión |
|---|---|---|
| https://github.com/calcom/cal.diy | disponibilidad y citas | MIT; evaluar integración, no duplicar agenda |
| https://github.com/medusajs/medusa | órdenes, catálogo, pagos y devoluciones | MIT núcleo; excluir componentes enterprise |
| https://github.com/getcoherence/openpartner | atribución, enlaces, comisiones y Stripe Connect | MIT declarado; madurez/seguridad no verificada |
| https://github.com/takeslice/takeslice-selfhosted | ciclo comisión, reembolso y pago manual | AGPL-3.0-only; referencia/servicio separado solo tras revisión de licencia |
| https://github.com/frappe/erpnext | reglas de comisiones y atribución | GPLv3; documentación https://docs.frappe.io/erpnext/sales-partner ; estudiar contratos de datos, no copiar sin revisión |
| https://github.com/moodle/moodle | formación, cuestionarios, progreso | GPLv3; evaluar LMS separado frente a Academy propia |
| https://github.com/chatwoot/chatwoot | bandeja omnicanal | MIT para núcleo; verificar enterprise; KELO ya tiene CRM, preferir reutilizar propio |
| https://github.com/Affitor/open-affiliate | directorio de afiliación | MIT; validar programas y condiciones, no fuente de demanda garantizada |
Stripe Connect https://stripe.com/connect/marketplaces es proveedor comercial, no software gratuito: onboarding/KYC, pagos y tarifas sujetos a aprobación. No activar. Auditar licencias, actividad, pruebas, seguridad y coste por componente antes de importar.

## Experiencia móvil propuesta
1. Alta gratuita, seleccionar idioma y ubicación aproximada necesaria; explicar comisiones y elegibilidad. Sin exigir compra.
2. Microcurso gratuito 45–60 min: oferta, cliente, preguntas, objeciones, cierre y ética. Simulación con IA; desbloqueo tras práctica, sin exigir compra.
3. Elegir oferta prevalidada con precio, disponibilidad, zona, comisión, reglas de devolución, demanda y fecha de liquidación.
4. Botón «Empezar a vender»: solicitar lead entrante autorizado o compartir enlace propio con contactos interesados. Reutilizar asignación actual, privacidad de número, permisos y WhatsApp oficial. No spam, extracción no autorizada ni mensajes masivos.
5. Guía del vendedor, agenda, catálogo, precio, preguntas, pago/reserva vía comercio, código de atribución. Mentor voluntario opcional; docentes contratados remunerados.
6. Confirmar pago/entrega con evidencia del comercio, registrar comisión pendiente, aprobada, revertida o liquidada. Idempotencia, reglas congeladas al vender, auditoría, separación tenant, no venta ficticia.
7. Si no hay leads, informar y ofrecer práctica/referidos voluntarios; no vender esperanza ni hacer esperar ocultando falta de demanda.

## Piloto sin gasto nuevo autorizado
Un comercio aliado y un servicio legítimo con capacidad (barbería, limpieza, detailing o producto existente con margen probado); 5–10 alumnos, demanda existente primero, permiso de atención a prospectos. No activar anuncios nuevos sin aprobación. Ejemplo hipotético: paquete $100, comisión alumno $20, KELO $5, saldo comercio $75 antes de costes y tasas; comprobar margen con comercio y contrato. Si negocio gasta $1 por lead y cierre 10%, coste adquisición $10 por venta; margen comercio después de comisiones y ads $65 menos prestación, tasas y devoluciones. Si cierra 3%, CAC $33.33. No confundir venta con cobro.
Escenario matemático: 10 leads calificados independientes a cierre supuesto 10% => 1 venta esperada, probabilidad teórica de >=1 = 65.1%; 20 => 87.8%. No es pronóstico ni garantía; tasas reales y dependencia desconocidas. No asignar leads ilimitados a cada alumno.
KPI: cohorte de todos inscritos elegibles; completan curso, reciben lead, primera venta pagada en 24/72h y 7 días, mediana tiempo a venta y cobro, comisión neta, usuarios sin ventas, coste por lead, cancelaciones, margen negocio y KELO, retención, quejas. Separar denominadores y reportar ceros. Ejemplo piloto 5–10 es exploratorio, no prueba de eficacia. Escalar solo cuando demanda por vendedor, calidad, remuneración y margen lo permitan.

## Implementación propuesta
Reutilizar CRM comercial, WhatsApp Connect, cola y Sales Coach; localizar rutas/símbolos en mapa antes de editar. Añadir catálogo de ofertas con cupos/eligibilidad, microcurso y simulación, asignación y reglas de comisiones, confirmación y ledger de pagos, tablero de cohorte. Demo aislada primero, real tras permisos y acuerdos. No construir nuevo CRM ni importar todos los repositorios; evaluar Cal.diy/OpenPartner primero según necesidad, luego Medusa si catálogo/órdenes lo justifican. Contratos, revisión laboral, fiscal, privacidad, pagos y devoluciones antes de operar. Sin nuevas facturas ni publicación de promesas de ingresos. 
