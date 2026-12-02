import { baseObject } from '../../shared/office-objects.js';

/** Catalog kinds that act as a computer: laptop-computer, hardware-dev-computer, digital-artist-computer. */
export const isComputerKind = (kind: string | undefined) => !!kind && /computer|laptop|ordenador/i.test(kind);

/** True when the interactive object with this id (a base or a placed object) is a computer. */
export function isComputerId(id: string | null, objects: { id: string; kind: string }[]) {
  if (!id) return false;
  if (isComputerKind(baseObject(id)?.kind)) return true;
  return objects.some(object => object.id === id && isComputerKind(object.kind));
}
