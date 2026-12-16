'use strict';
// Cola viva: bolsa aleatoria + inserción en caliente + PRIORIDAD DE ESTRENO 🔥
// (orden del fundador 2026-12-13: el video nuevo sale más veces para ganar
// el impulso del principio).
// - Peso por antigüedad desde su "fecha" (entrada/publicación ISO):
//   primeras 72 h ×3, días 4-7 ×2, después ×1. Sin fecha o fecha inválida
//   = ×1 (compatibilidad con la biblioteca y envíos viejos).
// - Cada vuelta de la bolsa repite cada video ×peso, barajado sin que el
//   mismo suene dos veces seguidas ni el último de una vuelta abra la otra
//   (si hay más de un video; con uno solo, repite él).
// - Estreno: un video nuevo (<72 h) metido en modo 'cola' pasa a sonar de
//   SIGUIENTE una vez, sin cortar el actual, si no hay otro ya de siguiente.
// - Modos al meter un video con el directo corriendo:
//   'ahora'     corta el actual y entra ya (el cortado vuelve a la bolsa)
//   'siguiente' entra en cuanto acabe el actual
//   'cola'      entra en la bolsa de esta ronda (×peso copias repartidas)
// Todo video metido queda en la biblioteca para las rondas siguientes.
const HORA = 3600e3;
function pesoDeFecha(fecha, ahora = Date.now()) {
  const t = fecha == null ? NaN : (typeof fecha === 'number' ? fecha : Date.parse(fecha));
  if (!Number.isFinite(t)) return 1;
  const edad = ahora - t;
  // Ronda 32: fecha futura absurda (p. ej. 2036 por dato corrupto) no es
  // estreno eterno: más de 48 h en el futuro = fecha inválida (×1). Dentro
  // de 48 h se tolera (reloj/zona horaria, estreno programado) y sigue ×3.
  if (edad < -48 * HORA) return 1;
  if (edad < 72 * HORA) return 3;
  if (edad < 7 * 24 * HORA) return 2;
  return 1;
}
class LiveQueue {
  constructor(ids = [], { loop = true, shuffle = true, rng = Math.random, fechas = {}, now = () => Date.now() } = {}) {
    this.loop = loop; this.shuffle = shuffle; this.rng = rng; this.now = now;
    this.library = [...new Set(ids)];
    this.fechas = new Map(Object.entries(fechas || {}));
    this.current = null; this.forcedNext = null; this.lastPlayed = null;
    this.bag = this._mixed(this.library, null);
  }
  peso(id) { return pesoDeFecha(this.fechas.get(id), this.now()); }
  _mixed(ids, avoidFirst) {
    // Expandir ×peso y repartir: siempre el de más copias restantes que no
    // sea el anterior (empates al azar) => nunca el mismo dos veces seguidas.
    const quedan = new Map(ids.map((id) => [id, this.peso(id)]));
    const a = [];
    let prev = avoidFirst && ids.length > 1 ? avoidFirst : null;
    let total = [...quedan.values()].reduce((s, n) => s + n, 0);
    while (total > 0) {
      let cand = [...quedan.entries()].filter(([id, n]) => n > 0 && id !== prev);
      if (!cand.length) cand = [...quedan.entries()].filter(([, n]) => n > 0);
      const max = Math.max(...cand.map(([, n]) => n));
      cand = cand.filter(([, n]) => n === max);
      const pick = this.shuffle ? cand[Math.floor(this.rng() * cand.length)][0] : cand[0][0];
      a.push(pick); quedan.set(pick, quedan.get(pick) - 1); total--; prev = pick;
    }
    return a;
  }
  _draw() {
    if (this.forcedNext) { const id = this.forcedNext; this.forcedNext = null; return id; }
    if (!this.bag.length) {
      if (!this.loop || !this.library.length) return null;
      this.bag = this._mixed(this.library, this.lastPlayed);
    }
    return this.bag.shift() ?? null;
  }
  start() { this.current = this._draw(); if (this.current) this.lastPlayed = this.current; return this.current; }
  advance() {
    this.current = this._draw();
    if (this.current) this.lastPlayed = this.current;
    return this.current;
  }
  // Inserta una copia de id en la bolsa evitando vecinos iguales si se puede.
  _insertar(id) {
    const ok = [];
    for (let i = 0; i <= this.bag.length; i++)
      if (this.bag[i - 1] !== id && this.bag[i] !== id
          && !(i === 0 && this.forcedNext === id)) ok.push(i);
    const at = ok.length ? ok[Math.floor(this.rng() * ok.length)]
      : Math.floor(this.rng() * (this.bag.length + 1));
    this.bag.splice(at, 0, id);
  }
  // Devuelve el id que debe sonar ya si mode='ahora', o null en otros modos.
  // fecha (ISO) opcional: fija/actualiza la antigüedad para el peso 🔥.
  add(id, mode = 'cola', fecha) {
    if (fecha !== undefined) this.fechas.set(id, fecha);
    if (!this.library.includes(id)) this.library.push(id);
    this.bag = this.bag.filter((x) => x !== id);
    if (mode === 'ahora') {
      if (this.current && this.current !== id && !this.bag.includes(this.current)
          && this.forcedNext !== this.current) {
        // El video cortado vuelve a la bolsa para sonar entero más tarde.
        this._insertar(this.current);
      }
      if (this.forcedNext === id) this.forcedNext = null;
      this.current = id; this.lastPlayed = id;
      return id;
    }
    if (mode === 'siguiente') {
      if (this.forcedNext && this.forcedNext !== id && this.forcedNext !== this.current
          && !this.bag.includes(this.forcedNext)) this.bag.unshift(this.forcedNext);
      this.forcedNext = id;
      return null;
    }
    // 'cola' + estreno 🔥: nuevo (<72 h) suena de siguiente una vez, sin
    // cortar el actual y sin desplazar a otro que ya esté de siguiente.
    if (this.peso(id) === 3 && this.current && this.current !== id && !this.forcedNext) {
      this.forcedNext = id;
      // Las copias extra de esta ronda quedan repartidas en la bolsa.
      for (let i = 1; i < this.peso(id); i++) this._insertar(id);
      return null;
    }
    if (id !== this.current && id !== this.forcedNext)
      for (let i = 0; i < this.peso(id); i++) this._insertar(id);
    return null;
  }
  peek() {
    const rest = [...this.bag];
    let next = this.forcedNext;
    if (!next && rest.length) next = rest.shift();
    const pesos = {};
    for (const id of this.library) pesos[id] = this.peso(id);
    return { current: this.current, next: next || null, queue: rest, library: [...this.library], pesos };
  }
}
module.exports = { LiveQueue, pesoDeFecha };
