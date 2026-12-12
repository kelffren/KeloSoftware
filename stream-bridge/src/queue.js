'use strict';
// Cola viva: bolsa aleatoria sin repetición + inserción en caliente.
// - La bolsa mezcla todos los videos y los pasa TODOS antes de repetir.
// - Al remezclar, el último de la ronda anterior no sale de primero.
// - Modos al meter un video con el directo corriendo:
//   'ahora'     corta el actual y entra ya (el cortado vuelve a la bolsa)
//   'siguiente' entra en cuanto acabe el actual
//   'cola'      entra en la bolsa en una posición al azar de esta ronda
// Todo video metido queda en la biblioteca para las rondas siguientes.
class LiveQueue {
  constructor(ids = [], { loop = true, shuffle = true, rng = Math.random } = {}) {
    this.loop = loop; this.shuffle = shuffle; this.rng = rng;
    this.library = [...new Set(ids)];
    this.current = null; this.forcedNext = null; this.lastPlayed = null;
    this.bag = this._mixed(this.library, null);
  }
  _mixed(ids, avoidFirst) {
    const a = [...ids];
    if (this.shuffle) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      if (a.length > 1 && avoidFirst && a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]];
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
  // Devuelve el id que debe sonar ya si mode='ahora', o null en otros modos.
  add(id, mode = 'cola') {
    if (!this.library.includes(id)) this.library.push(id);
    this.bag = this.bag.filter((x) => x !== id);
    if (mode === 'ahora') {
      if (this.current && this.current !== id && !this.bag.includes(this.current)
          && this.forcedNext !== this.current) {
        // El video cortado vuelve a la bolsa para sonar entero más tarde.
        this.bag.splice(Math.floor(this.rng() * (this.bag.length + 1)), 0, this.current);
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
    // 'cola': posición al azar dentro de lo que queda de ronda.
    if (id !== this.current && id !== this.forcedNext)
      this.bag.splice(Math.floor(this.rng() * (this.bag.length + 1)), 0, id);
    return null;
  }
  peek() {
    const rest = [...this.bag];
    let next = this.forcedNext;
    if (!next && rest.length) next = rest.shift();
    return { current: this.current, next: next || null, queue: rest, library: [...this.library] };
  }
}
module.exports = { LiveQueue };
