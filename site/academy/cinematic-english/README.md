# KELO Cinematic English — el curso de inglés como serie interactiva

Fecha UTC 2026-12-06 · Muse · Mandato del fundador: que el curso de inglés de
KELO Academy sea el más grande, con historias cinematográficas, material
interactivo, efectos visuales y una decisión del usuario cada pocos segundos.

## Concepto

No es un curso con lecciones sueltas: es una **serie**. Cada temporada es un
mundo real del alumno (la tienda, la calle, el teléfono, el trabajo) y cada
episodio es una historia de 3 a 5 minutos donde el alumno es el protagonista y
tiene que resolver la situación hablando inglés. La gramática no se explica
primero: se gana usándola bajo presión, como en la vida real.

## Mecánica de cada episodio

- **Decisión constante**: cada escena termina en una elección de qué decir en
  inglés (3 opciones), con cuenta regresiva visible que se acorta. Entre
  escenas hay micro-decisiones rápidas (números, palabras, escucha).
- **Consecuencias narrativas**: cada elección mueve la historia. Un medidor de
  resultado (venta, confianza, tiempo) sube o baja; el personaje reacciona.
- **Racha, corazones y XP**: combo con multiplicador, 3 corazones por
  episodio, XP por frase ganada, nota final S/A/B/C y finales ramificados.
- **Frases ganadas**: cada frase correcta entra al banco personal del alumno
  con significado y pronunciación guiada para hispanohablantes, y entra al
  repaso espaciado existente de Academy (1/2/4/8… días).
- **Cinematografía**: fondos por escena, zooms y paneos tipo cámara,
  transiciones, diálogo con máquina de escribir, sacudida al fallar,
  partículas al encadenar aciertos. Todo con CSS/SVG y audio local, sin
  servicios externos ni gasto nuevo.

## Mapa del curso

8 temporadas, 78 episodios planificados más un episodio jefe por temporada.
El detalle vive en `mapa-curso.json`.

1. **La tienda** (atención al cliente) — 12 episodios
2. **Ventas y cierre** — 12 episodios
3. **Delivery y la calle** — 10 episodios
4. **Teléfono y WhatsApp** — 10 episodios
5. **Trabajo y entrevistas** — 10 episodios
6. **Dinero, banco y papeles** — 8 episodios
7. **Salud y emergencias** — 8 episodios
8. **Viajes y aeropuerto** — 8 episodios

## Constitución y negocio

- **80/20**: las temporadas completas son gratuitas sin suscripción (mínimo
  80% exigido). El máximo 20% de pago/personalizado queda para práctica de voz
  con tutor, episodios personalizados por oficio y constancia verificada
  futura. Sin precios aprobados todavía; no se activa ningún cobro.
- **Comprador y valor**: alumno hispanohablante que trabaja o quiere trabajar
  atendiendo clientes en inglés; el fundador y su equipo son los primeros
  usuarios reales. Valor: inglés usable en el trabajo desde el primer
  episodio, sin estudiar gramática abstracta.
- **Hipótesis de ingresos**: retención y activación hacia herramientas KELO;
  premium opcional de voz/tutoría dentro del 20%. Sin inventar ingresos.
- **Costes**: cero gasto nuevo. Contenido original en español e inglés,
  producido como datos; sin licencias de terceros.
- **Riesgos**: producción de episodios a escala (se mitiga con formato de
  datos y plantilla de guion), fidelidad pedagógica (frases reales de trabajo,
  revisión del fundador), progreso local manipulable (ya conocido en Academy).
- **KPI**: episodios terminados por alumno, frases dominadas en repaso,
  retorno al día siguiente, nota media por episodio, alumnos que completan una
  temporada.

## Formato de contenido

Cada episodio es un JSON en esta carpeta (`episodio-01.json` es el piloto
completo): escenas con narración, diálogo, decisión con opciones y
consecuencias, frase ganada y finales. El objetivo es que el motor de Academy
renderice las escenas desde ese JSON; hoy el episodio jugable conserva su
guion inline y la integración comparte estado, XP y repaso. El esquema está
documentado dentro del propio JSON piloto.

## Estado

- Episodio 1 jugable y conectado a Academy: +10 XP la primera vez que se
  cierra la venta, 12 frases al repaso 1/2/4/8…30 días, progreso en Explorar
  y Mi aprendizaje. Reintentar no duplica XP ni frases.
- El piloto también se puede abrir por separado; fuera del sitio avisa de que
  no puede guardar el progreso.
- Pruebas 2026-12-06: 54/54 `tests/academy.test.mjs`, 6/6
  `tests/academy-explore.test.mjs` y recorrido headless Chrome/CDP PASS;
  CI/Pages e iPhone físico pendientes.
- Siguiente paso: unificar el render desde `episodio-01.json` (14 escenas) con
  el guion inline actual (15 pasos), completar la temporada 1 y validar en
  teléfono real.
