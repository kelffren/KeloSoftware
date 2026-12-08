# KELO Time Rush — Black Lab
## Anexo: Sensory Reward Engine
Fecha: 2026-12-08. Estado: propuesta experimental, no implementada.

Objetivo: mejorar la satisfacción audiovisual de cada interacción y medir aprendizaje e inmersión. Sin apuestas, resultados engañosos ni obstáculos para salir.

## Mecánicas
1. Explosión de puntuación: partículas hacia el marcador.
2. Contador ascendente: animación de puntos reales.
3. Rodillos: traducción, escucha y contexto, completados por habilidad demostrada.
4. Lluvia de monedas visuales al cumplir objetivos reales.
5. Multiplicador físico: escala, vibración y fuego.
6. Campanas de victoria al superar récords.
7. Vibración progresiva configurable, según soporte del dispositivo.
8. Revelación cinematográfica de habilidades desbloqueadas.
9. Fusión de símbolos de competencias dominadas.
10. Ondas expansivas en aciertos perfectos.
11. Música dinámica según multiplicador.
12. Esfera de energía cargada con aciertos.
13. Descarga visual al completar el objetivo.
14. Cascada de combinaciones por objetivos simultáneos reales.
15. Transformación ambiental según rendimiento.
16. Golpes de impacto al derrotar jefes.
17. Notas musicales acumulativas sincronizadas con aciertos.
18. Cristales coleccionables por dominio demostrado.
19. Celebraciones proporcionales al logro.
20. Animación especial al superar récords.

## Arquitectura propuesta
- Impact Engine: partículas, ondas, vibraciones y movimiento.
- Reward Engine: puntuación animada y celebraciones.
- Anticipation Engine: carga y revelación de objetivos explícitos.
- Sound Engine: efectos originales, música dinámica y prioridad absoluta de voz durante escucha.
- Combo Engine: multiplicadores, fusiones y reacciones en cadena.

Contratos propuestos: eventos answer.correct, answer.incorrect, combo.changed, mastery.earned, boss.defeated, record.beaten. El estado educativo y la puntuación son independientes de la animación. Los efectos no bloquean respuestas ni alteran el cronómetro. Mantener corrección visible 1.5 segundos y reintento tras una pregunta intermedia. Ajustes de sonido y movimiento reducido. Verificar volumen en Safari/iPhone; la voz del prototipo integrado se escucha baja según el fundador.

## Validación
Comparar ECLIPSE V2 con el módulo activado y desactivado. Referencia subjetiva anterior (CHAOS V1): diversión 9/10, intensidad 6/10, inmersión 6/10, ganas de repetir 8/10. Medir además precisión, recuperación a 24 horas, conocimiento adquirido por minuto y facilidad de finalizar. No atribuir causalidad a una sola prueba. Sin implementación ni validación técnica todavía.

## Valor y costes
Comprador: estudiante de inglés. Valor indirecto: experiencia y aprendizaje; ingresos no estimados. Mantener compatibilidad con acceso gratuito 80/20. Costes previstos bajos con CSS/Web Audio y recursos propios; verificar rendimiento, accesibilidad y licencias. No activar gastos. Dependencias: Time Rush, eventos de puntuación y dominio, audio y almacenamiento local. Priorizar prototipo sensorial antes de mapas y personajes.
