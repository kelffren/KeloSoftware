import { mountLingo } from './ui.mjs';
let storage; try { storage = localStorage; storage.getItem('x'); } catch { storage = { getItem: () => null, setItem() { throw Error('no storage'); } }; }
if (window.parent !== window) document.documentElement.classList.add('embedded');
mountLingo(document.getElementById('app'), { storage, hash: true });
