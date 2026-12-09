# KELO Discovery Engine — Blueprint v1.0

Estado: propuesta de arquitectura, pendiente de implementación y validación. Nombre provisional.

## 1. Misión
Convertir conocimiento desconocido en conocimiento comprensible y utilizable mediante experiencias breves, contextualizadas, audiovisuales e interactivas. Comenzar incluso con estudiantes que jamás han escuchado inglés. El motor será reutilizable para ventas, economía e IA.

## 2. Constitución pedagógica
- No exigir conocimientos que no se hayan presentado o detectado previamente, excepto en el diagnóstico voluntario.
- Explicar en el idioma del estudiante con palabras cotidianas, sin terminología técnica obligatoria.
- Presentar un concepto nuevo por interacción inicial; combinar conceptos ya conocidos progresivamente.
- Enseñar significado, contexto, sonido y uso; no confundir reconocimiento con dominio.
- Permitir repetir, escuchar lentamente, pedir otra explicación y saltar lo conocido sin penalización.
- No imponer cronómetros ni recompensar permanencia pasiva. Monedas KELO por competencias demostradas, sin apuestas ni pérdidas por equivocarse.

## 3. Diagnóstico adaptativo
Ofrecer «Empiezo desde cero» y «Ya sé algo». La primera opción evita el examen y comienza con ayuda completa. La segunda presenta muestras de reconocimiento auditivo, significado, producción y conversación, aumentando dificultad según resultados. Registrar cada competencia por separado. Permitir omitir micrófono y corregir la clasificación durante las lecciones. No inferir un nivel oficial CEFR de una prueba breve.

## 4. Máquina de estados
UNKNOWN → INTRODUCED → UNDERSTOOD → RECOGNIZED → RECALLED → APPLIED → RETAINED.
Una respuesta correcta con pistas no demuestra recuerdo independiente. Los errores devuelven a una explicación alternativa o práctica asistida. RETAINED requiere recuperación diferida; el motor de memoria puede reabrir competencias debilitadas.

## 5. Ciclo de descubrimiento
1. Situación visual o narrada: un compañero llega y saluda.
2. Audio natural: «Hi!»; mostrar texto y traducción «¡Hola!».
3. Explicación: «Puedes decir Hi a un amigo, a un compañero o a alguien que acabas de conocer si quieres saludar de manera cercana».
4. Escuchar de nuevo, opcionalmente lento; guía articulatoria cuando sea útil.
5. Elegir qué decir en una situación parecida, usando solo contenido presentado.
6. Ocultar respuesta y recuperar sin ayuda, oralmente o por texto.
7. Usar en otra situación; combinar con conocimiento previo.
8. Programar repaso diferido y actualizar perfil.

Ejemplo de contraste: Hello también significa hola y funciona en muchas situaciones, incluso al contestar el teléfono. Hi no está reservado exclusivamente a conocidos. Evitar reglas falsas por simplificar.

## 6. Experiencia cinematográfica
Escenas breves con personajes, expresiones, objetos y acciones; controles visibles de audio, subtítulos, repetir y continuar. Una acción significativa por pantalla. El personaje responde a la elección del estudiante. No exigir interacción constante si interrumpe la comprensión. Diseño móvil primero, teclado estable, soporte de lector de pantalla, movimiento reducido, alternativa textual y audio normalizado. Precargar siguiente escena con presupuesto de recursos; fallback sin animación ni conexión cuando haya contenido local.

## 7. Grafo de conocimiento
Cada nodo representa un significado o uso concreto, no solo una cadena de texto. Las aristas representan prerrequisitos, variantes, contrastes y composiciones. Ejemplo: I + want + water → I want water. Presentar significado natural de la oración y permitir tocar cualquier palabra para ver su significado en ese contexto. Usar el vocabulario frecuente del proyecto como insumo, no como orden obligatorio; verificar licencia y calidad del corpus.

## 8. Contrato de datos propuesto
```ts
type DiscoveryState = 'UNKNOWN'|'INTRODUCED'|'UNDERSTOOD'|'RECOGNIZED'|'RECALLED'|'APPLIED'|'RETAINED';
interface Concept {
  id: string; domain: string; targetLocale: string; learnerLocale: string;
  surface: string; senseId: string; naturalMeaning: string;
  simpleExplanation: string; prerequisites: string[];
  contexts: {id:string; situation:string; utterance:string; meaning:string}[];
  audioRef?: string; sourceRefs: string[]; contentVersion: number;
}
interface LearnerConcept {
  learnerId: string; conceptId: string; state: DiscoveryState;
  independentSuccesses: number; assistedSuccesses: number;
  lastPracticedAt?: string; nextReviewAt?: string;
}
interface DiscoveryEvent {
  eventId:string; learnerId:string; conceptId:string; activityId:string;
  kind:'exposure'|'recognition'|'recall'|'application';
  correct?:boolean; hintsUsed:number; occurredAt:string;
}
```
Los eventos deben ser idempotentes; validar identidad y permisos en servidor. No almacenar grabaciones por defecto. Guardar progreso con separación por estudiante y políticas RLS si se usa Supabase.

## 9. Orquestador
```text
nextActivity(profile, graph, goal):
  if profile.needsPlacement and not profile.startsFromZero:
    return nextAdaptiveDiagnostic()
  if dueReviewExists(profile):
    return contextualReview()
  concept = selectRelevantConceptWithSatisfiedPrerequisites(graph, profile, goal)
  if concept is absent: return consolidationActivity()
  return activityForState(concept, profile)
```
Priorizar utilidad cotidiana, prerrequisitos satisfechos, objetivo personal y dificultad observada. Limitar contenido nuevo cuando aumentan errores. El generador de IA propone contenido estructurado; validadores y revisión pedagógica verifican traducción, contexto, prerrequisitos y audio antes de publicar. El modelo no decide por sí solo el dominio.

## 10. Integraciones propuestas
Academy Engine: sesiones y catálogo. Accelerated Learning / Memory Engine: repasos y perfil. Experience Engine: escenas y accesibilidad. Fonética: audio y práctica articulatoria. Sentence Builder: composición acumulativa. Mundo virtual: aplicación contextual. Economía KELO: recompensa idempotente por logro verificado. Commerce: acceso según plan, sin bloquear el diagnóstico básico. Reutilizar componentes existentes tras inspeccionar repositorio; no duplicar motores.

## 11. Métricas y validación
Medir conceptos recuperados sin pistas por minuto activo, retención a 24 h y 7 días, transferencia a situaciones nuevas, tasa de ayuda, abandono y errores de clasificación. Separar reconocimiento, comprensión auditiva y producción. Comparar presentación contextual frente a tarjetas convencionales con tiempo equivalente y pruebas diferidas. No afirmar mejoras hasta obtener resultados. No usar tiempo de pantalla como métrica principal.

## 12. Implementación por fases
Fase A: inventario de código y contratos; leer AGENTS.md y mapa maestro. Fase B: prototipo de saludos con diagnóstico opcional y 20 conceptos revisados. Fase C: persistencia, grafo y repasos. Fase D: audio, pronunciación y escenas reutilizables. Fase E: integración con conversaciones y recompensas. Fase F: pruebas con principiantes absolutos y expansión del catálogo.

## 13. Criterios de aceptación
- Un principiante absoluto completa una escena sin conocer inglés previamente.
- Ninguna pregunta de enseñanza exige un concepto desconocido sin presentación o ayuda.
- Las explicaciones son comprensibles sin vocabulario gramatical.
- Los errores ofrecen ayuda, no castigos; el estudiante puede repetir o salir.
- El progreso persiste y no se duplica por reintentos de red.
- Se puede completar el flujo sin micrófono y con movimiento reducido.
- Las pruebas separan acierto asistido de recuerdo independiente.
- Los cambios incluyen pruebas, documentación y registro de agente, fecha, archivos y decisiones.

## 14. Ubicación
blueprints/KELO-DISCOVERY-ENGINE-BLUEPRINT.md. Los nombres de interfaces y módulos son propuestas, sujetos a los contratos existentes.
