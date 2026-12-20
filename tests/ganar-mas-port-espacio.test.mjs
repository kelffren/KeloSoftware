// Port exacto del espacio ingles-para-ganar-mas v7 al interior del curso (muestra previa).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
const css = readFileSync(new URL('../site/academy/ganar-mas-espacio.css', import.meta.url), 'utf8');
const index = readFileSync(new URL('../site/academy/index.html', import.meta.url), 'utf8');

test('home del espacio: textos exactos de la foto', () => {
  for (const s of ['Inglés para<br>la vida real','Saludar y preguntar','Hoy atiendes a tu primer cliente en inglés.','Empezar lección','How can I help you today?','¿En qué puedo ayudarle hoy?','KELO ACADEMY','Frase del día','Tu ruta'])
    assert.ok(ui.includes(s), s);
});
test('assets del espacio copiados y referenciados', () => {
  const route = readFileSync(new URL('../site/academy/ruta.css', import.meta.url), 'utf8');
  assert.ok(route.includes('url(assets/atlas.webp)'));
  assert.ok(existsSync(new URL('../site/academy/assets/atlas.webp', import.meta.url)));
  assert.ok(ui.includes('kelffren-avatar.webp'));
  for (let d = 1; d <= 30; d++)
    assert.ok(existsSync(new URL('../site/academy/assets/ganar-mas-espacio/thumb-dia-'+d+'.webp', import.meta.url)));
});
test('una sola barra Inicio/Ruta/Repaso/Método y shell global oculto', () => {
  assert.match(css, /body:has\(\.gm-espacio\) \.top,body:has\(\.gm-espacio\) #nav\{display:none\}/);
  for (const s of ["'Inicio'","'Ruta'","'Repaso'","'Método'"]) assert.ok(ui.includes(s), s);
  assert.ok(index.includes('ganar-mas-espacio.css'));
});
test('lección paso 2 y mapa Tu ruta: elementos de las fotos del fundador', () => {
  for (const s of ['EPISODIO 01','Paso 2 de 4','Entra un cliente. Salúdalo y ofrécele ayuda.','Escuchar','Más lento','Por partes','How can I','Cómo puedo','help you','ayudarle','today','hoy','Grabar mi voz','Escucha tu grabación y compárala con la mía.','30 conversaciones','Tu ruta','Semana ','Supervivencia','Esta semana aprendes a atender a un cliente.','Hola, me llamo…','Precio y entrega','Pedir comida','Viajar en metro','Pedir direcciones','Tu primera conversación','Graba de 1 a 2 minutos'])
    assert.ok(ui.includes(s), s);
  for (const a of ['hero-mapa.webp','kelffren-leccion.webp','thumb-dia-1.webp','thumb-dia-7.webp']) {
    assert.ok(existsSync(new URL('../site/academy/assets/ganar-mas-espacio/'+a, import.meta.url)), a);
    assert.ok(ui.includes(a)||ui.includes('thumb-dia-'), a);
  }
});
test('pestaña Ruta abre Tu ruta y fuera la lista vieja por actos', () => {
  assert.ok(ui.includes("gmeTabbar({map:false,onHome,onRoute:onShowMap,openMenu,due:due.length})"));
  assert.ok(ui.includes('Ver Tu ruta'));
  assert.ok(!ui.includes('gm-act-head'));
});
test('Curso sin módulos viejos: fuera «Profundiza» (orden fundador 2026-12-12)', () => {
  assert.ok(!ui.includes('gm-module'), 'sin secciones de módulos en Curso');
  assert.ok(!ui.includes('gm-prof-head'), 'sin cabecera Profundiza');
  assert.ok(!ui.includes('Profundiza · las lecciones de siempre'));
  assert.ok(ui.includes('Ver Tu ruta'), 'Tu ruta sigue');
});

test('miniaturas propias días 8-30 y ruta muestra 29-30 (ciclos 2-4 bucle curso): existen y la ruta las usa', () => {
  for (let d = 8; d <= 30; d++)
    assert.ok(existsSync(new URL('../site/academy/assets/ganar-mas-espacio/thumb-dia-' + d + '.webp', import.meta.url)), 'thumb-dia-' + d);
  assert.ok(ui.includes("'thumb-dia-'+d+'.webp'"), 'la ruta usa thumb-dia-N en los 30 días');
  assert.ok(ui.includes('to=week===4?30:week*7'), 'la semana 4 muestra hasta el día 30');
  assert.ok(ui.includes('HITO FINAL · Tu conversación de 10 minutos'), 'el cierre visible es el hito final');
  assert.ok(ui.includes('const GME_TITLES=DAYS.map(d=>d.title)'), 'título de ruta = título de lección, fuente única');
  assert.ok(!ui.includes('En el hotel: el huésped') && !ui.includes('En el taller: explicar el problema'), 'fuera títulos de otro curso');
});

test('deuda abierta en días bloqueados (ciclo 6 bucle curso): teaser del hook real, sin desbloquear', () => {
  assert.ok(ui.includes("else if(locked)"), 'solo días bloqueados enseñan teaser');
  assert.ok(ui.includes('DAYS[d-1].hook'), 'teaser sale del hook real de la lección, fuente única');
  assert.ok(ui.includes('gme-tl-teaser'), 'teaser con clase propia');
  assert.ok(ui.includes("if(locked)row.setAttribute('aria-disabled','true')"), 'el día sigue bloqueado: deuda abierta, no atajo');
});

test('Paso 2 pro extendido a días 2–30 (veredicto fundador 2026-12-15): plantilla desde DAYS', () => {
  const app = readFileSync(new URL('../site/academy/app.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('function gmePaso2Data(day,profile)'), 'datos parametrizados por día');
  assert.ok(ui.includes('const d=DAYS[day-1]'), 'fuente única DAYS, nada inventado');
  assert.ok(ui.includes("const flip=day%2===0"), 'Kelffren alterna de lado día a día');
  assert.ok(ui.includes("phrase.style.whiteSpace='normal'"), 'frase larga envuelve, sin nowrap');
  assert.ok(css.includes('.gme-kelffren-card.gme-flip'), 'CSS del lado alterno');
  assert.ok(app.includes("if(['day','pairs','ear'].includes(mode)){disposeCinema=ui.ganarMasLessonPaso2(box,{day:dayN,entry:mode,storage"), 'todos los días entran por Paso 2 pro');
  assert.ok(!app.includes('dayN===1&&mode'), 'ya no es solo el Día 1');
});
