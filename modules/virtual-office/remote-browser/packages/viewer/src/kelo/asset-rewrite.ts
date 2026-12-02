/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: make the gateway's sealed asset URLs absolute.
 *
 * The gateway rewrites page resources to origin-relative `/s/<sid>/a/<token>` URLs, which only
 * resolve when the viewer is served by the gateway itself. Embedded in the office, the viewer
 * may live on another origin (GitHub Pages) than the office server that proxies the gateway, so
 * those URLs are rewritten to `<assetBase>/s/<sid>/a/<token>` before the mirror sees them.
 *
 * Only structured messages that can carry URLs are walked (never `px` frames, whose base64
 * payload could contain the pattern by chance).
 */
import type { Down } from "@mirror/protocol";

const SEALED = /(^|[\s"'(,])\/s\/([A-Za-z0-9_-]+)\/a\//g;
const WALKED: ReadonlySet<string> = new Set(["snapshot", "delta", "tabs", "chrome"]);

export function absolutizeAssetUrls(text: string, assetBase: string): string {
  if (!text.includes("/s/")) return text;
  return text.replace(SEALED, (_m, lead: string, sid: string) => `${lead}${assetBase}/s/${sid}/a/`);
}

/** Rewrites in place and returns the same message. `assetBase` has no trailing slash. */
export function rewriteDownMessage<T extends Down>(message: T, assetBase: string): T {
  if (!WALKED.has(message.t)) return message;
  walk(message as unknown, assetBase, 0);
  return message;
}

function walk(node: unknown, base: string, depth: number): void {
  if (depth > 200 || node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const value = node[i] as unknown;
      if (typeof value === "string") node[i] = absolutizeAssetUrls(value, base);
      else walk(value, base, depth + 1);
    }
    return;
  }
  const record = node as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const value = record[key];
    if (typeof value === "string") record[key] = absolutizeAssetUrls(value, base);
    else walk(value, base, depth + 1);
  }
}
