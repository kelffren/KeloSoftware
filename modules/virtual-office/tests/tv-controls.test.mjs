import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { BAR_HEIGHT, BAR_MAX_WIDTH, barSize, shownSize } from "../src/windowBar.js";

test("minimized bar keeps a small fixed size; an open window keeps its geometry", () => {
  assert.deepEqual(barSize({ w: 560, h: 440 }), { w: BAR_MAX_WIDTH, h: BAR_HEIGHT });
  assert.deepEqual(barSize({ w: 200, h: 300 }), { w: 200, h: BAR_HEIGHT });
  assert.deepEqual(barSize({ w: 100, h: 300 }), { w: 160, h: BAR_HEIGHT });
  assert.deepEqual(shownSize({ w: 560, h: 440 }, true), { w: BAR_MAX_WIDTH, h: BAR_HEIGHT });
  assert.deepEqual(shownSize({ w: 560, h: 440 }, false), { w: 560, h: 440 });
});

test("the window minimize and the IPTV fullscreen are two distinct controls", async () => {
  const tv = await readFile(new URL("../src/keloTv/KeloTv.tsx", import.meta.url), "utf8");
  const win = await readFile(new URL("../src/FloatingWindow.tsx", import.meta.url), "utf8");
  const en = await readFile(new URL("../src/i18n/en.ts", import.meta.url), "utf8");
  // different labels, both translated
  for (const label of ["Minimizar ventana de la tele", "Restaurar ventana de la tele", "Pantalla completa del IPTV", "Salir de la pantalla completa del IPTV"]) {
    assert.ok(tv.includes(`t("${label}")`), label);
    assert.ok(en.includes(`"${label}":`), `en: ${label}`);
  }
  // minimize lives in the window bar (FloatingWindow), fullscreen over the picture (KeloTv) and never in the bar
  assert.ok(win.includes('data-window-control="minimize"'));
  assert.ok(!win.includes("kelo-iptv-fullscreen"));
  assert.ok(tv.includes('data-testid="kelo-iptv-fullscreen"'));
  assert.ok(!tv.includes('data-window-control="minimize"'));
  // minimizing leaves fullscreen first; the window opts into the bar that keeps the content mounted
  assert.match(tv, /minimizedBar/);
  assert.match(tv, /onMinimizeChange=\{\(min\) => \{ if \(min\) leaveCinema\(\); \}\}/);
  // the bar hides the content with CSS only (no unmount) in FloatingWindow
  assert.match(win, /display:min\?'none':'block'\}\}>\{children\}/);
});
