export const reactions = Object.freeze(['👍','❤️','🔥','✅','🎉','👀']);
export function presenceLabel(state) {
  if (state==='online') return 'En línea';
  if (state==='away') return 'Ausente';
  return 'Desconectado';
}
export function initials(name) {
  const parts=String(name||'K').trim().split(/\s+/).filter(Boolean).slice(0,2);
  return parts.map(part=>part[0]).join('').toUpperCase() || 'K';
}
export function storageUrlPath(path) {
  return String(path||'').split('/').filter(Boolean).map(encodeURIComponent).join('/');
}
export function sameId(left, right) { return left!=null && right!=null && String(left)===String(right); }
