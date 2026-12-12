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
  for (const a of ['hero-atenea.webp','escena-semana-1.webp','escena-semana-4.webp','kelffren-avatar.webp']) {
    assert.ok(existsSync(new URL('../site/academy/assets/ganar-mas-espacio/'+a, import.meta.url)), a);
    assert.ok(ui.includes(a)||ui.includes('escena-semana-'), a);
  }
});
test('una sola barra Curso/Repaso/Método y shell global oculto', () => {
  assert.match(css, /body:has\(\.gm-espacio\) \.top,body:has\(\.gm-espacio\) #nav\{display:none\}/);
  for (const s of ["'Curso'","'Repaso'","'Método'"]) assert.ok(ui.includes(s), s);
  assert.ok(index.includes('ganar-mas-espacio.css'));
});
