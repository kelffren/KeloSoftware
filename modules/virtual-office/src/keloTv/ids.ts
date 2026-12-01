import { baseObject } from "../../shared/office-objects.js";
import { isTelevision } from "./catalog";

export function isTelevisionId(id: string | null, objects: { id: string; kind: string }[]) {
  if (!id) return false;
  if (isTelevision(baseObject(id)?.kind)) return true;
  return objects.some(object => object.id === id && isTelevision(object.kind));
}
