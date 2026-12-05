// Academy tab «KeloLingo»: mounts the full module from site/lingo (also available as its own floating window).
// The first KeloLingo lessons live on as the «Fonética del inglés americano» course; v1 progress migrates automatically.
import { mountLingo } from '../lingo/ui.mjs';
export function lingoScreen(box, storage) {
  const host = document.createElement('div'); host.className = 'kl-embed'; box.append(host);
  mountLingo(host, { storage });
}
