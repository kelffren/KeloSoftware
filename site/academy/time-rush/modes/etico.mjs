// KELO Time Rush · Modo Ético (clásico). The original game: every reward is tied to a real learning event (session.mjs).
// This layer adds nothing on top of the shared engine; it exists so game.mjs treats both modes the same way.
export function createEtico() {
  return { id: 'etico', label: 'Ético', theme: '#F5F5F7', enter() {}, leave() {}, intro() {}, start() {}, answer() {}, tick() {}, end() {}, stop() {} };
}
