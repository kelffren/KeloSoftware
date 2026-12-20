// Solo vocabulario local. Las recompensas del personaje pertenecen al servidor.
export function seen(exercise) {
  const english = exercise?.word || exercise?.speak;
  if (english) globalThis.KeloArbolBus?.registrarVista(english, 'KELO RPG');
}

export function resolved(exercise, result, answer) {
  if (typeof result?.correct !== 'boolean' || result.expired) return;
  // En traducción inversa el prompt está en español y el servidor oculta el inglés.
  const english = result.reteach?.en || result.reteach?.word || exercise?.word ||
    exercise?.speak || (result.correct && answer);
  if (!english) return;
  const tree = globalThis.KeloArbolBus;
  if (result.correct) tree?.registrarAcierto(english, 'KELO RPG', 15);
  else tree?.registrarFallo(english, 'KELO RPG');
}
