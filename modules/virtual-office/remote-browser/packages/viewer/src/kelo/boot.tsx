/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: entry point of the embeddable viewer (embed.html).
 *
 * The office hosts this page in a same-origin <iframe> inside a FloatingWindow. The iframe gives
 * the viewer its own document, so upstream's global CSS (#shell, html, body) and its `document`
 * lookups cannot touch or be touched by the office. The session token never appears in the URL:
 * the office hands it over with postMessage after this page announces `kelo-rb:ready`.
 */
import { render } from "preact";

import { App } from "../app";
import type { EmbedFatalReason } from "./embed-options";
import { parseInit } from "./init";

export function boot(win: Window = window): void {
  const parent = win.parent;
  const origin = win.location.origin;
  let started = false;
  win.addEventListener("message", (event: MessageEvent) => {
    if (started || event.source !== parent || event.origin !== origin) return;
    const init = parseInit(event.data);
    if (init === null) return;
    started = true;
    const root = win.document.getElementById("root");
    if (root === null) return;
    render(
      <App
        embed={{
          socketUrl: init.socketUrl,
          protocols: init.protocols,
          assetBase: init.assetBase,
          onFatal: (reason: EmbedFatalReason) => parent.postMessage({ type: "kelo-rb:fatal", reason }, origin),
        }}
      />,
      root,
    );
    parent.postMessage({ type: "kelo-rb:started" }, origin);
  });
  parent.postMessage({ type: "kelo-rb:ready" }, origin);
}

boot();
