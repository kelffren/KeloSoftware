export function treeLink(word) {
  const tree = globalThis.KeloArbolBus?.estado();
  const suffix = word ? '?palabra=' + encodeURIComponent(word) : '';
  const count = tree ? tree.encendidas + ' / ' + tree.totalOficiales : '';
  return `<a class="arena-tree" href="../arbol-palabras/${suffix}">
    <span>${word ? 'Ver en el Árbol' : 'Árbol de Palabras'}</span><b>${count} ›</b></a>`;
}

const rush = query => `href="../academy/time-rush/?${query}&amp;desde=rpg"`;
function tile(title, detail, target, row) {
  const tag = target.startsWith('href') ? 'a' : 'button';
  return `<${tag} class="arena-mode" ${target}>
    ${row === undefined ? '' : `<span class="arena-art" style="--row:${row}%"></span>`}
    <strong>${title}</strong><small>${detail}</small></${tag}>`;
}
const team = (size, variant) => tile(`${size} vs. ${size}`,
  variant === 'normal' ? 'Igualdad' : 'Coliseo',
  `data-kgo="equipo" data-kselector="[data-f3='create-team'][data-format='${size}'][data-variant='${variant}']" data-kclick="1"`);

export function battleHub() {
  return `<div class="arena-hub">
    <div class="arena-grid">
      ${tile('Jefes de capítulo', 'Lucha con lo aprendido', 'data-kgo="jefes"', 99.6)}
      ${tile('Coliseo · 1 vs. 1', 'Usa tu equipamiento', rush('coliseo=1'), 33.5)}
      ${tile('Berserker', 'Sobrevive a la IA', rush('berserker=1'), 66.4)}
      ${tile('Combate · 1 vs. 1', 'En igualdad de poder', rush('modo=combat'), 0.4)}
    </div>
    ${treeLink()}
    <h2>Retos y práctica</h2>
    <div class="arena-grid">
      ${tile('Relámpago', 'Duelo de palabras', rush('modo=battle'))}
      ${tile('Carrera', 'Gana por velocidad', rush('modo=race'))}
      ${tile('Parejas', 'Juega en pareja', rush('parejas=1'))}
      ${tile('Entrenar', 'Practica tus reflejos', 'data-kgo="jefes" data-training="1"')}
    </div>
    <h2>Salas de equipo</h2>
    <div class="arena-grid">
      ${team(2, 'normal')}${team(3, 'normal')}
      ${team(2, 'coliseo')}${team(3, 'coliseo')}
      ${tile('Mazmorras', 'Tres retos cooperativos', 'data-kgo="equipo" data-kselector="[data-f3=create-dungeon]"')}
      ${tile('Unirme', 'Con código de sala', 'data-kgo="equipo" data-kselector="[data-f3=join]"')}
    </div>
    <h2>Guerra de clanes</h2>
    <div class="arena-grid">
      ${tile('Mapa mundial', 'Ataca o defiende', 'data-kgo="mundo"')}
      ${tile('Expediciones', 'Consigue gemas', 'data-kgo="expediciones"')}
      ${tile('Mi clan', 'Aliados y reliquias', 'data-kgo="clan"')}
      ${tile('Clasificación', 'Los mejores del reino', 'data-kgo="tops"')}
    </div>
  </div>`;
}
