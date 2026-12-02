/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: options and socket factory that let the viewer run embedded in the KELO office.
 */
export type EmbedFatalReason = "idle" | "unreachable";

export interface ViewerEmbedOptions {
  /** Absolute ws(s) URL of the (proxied) gateway socket. */
  socketUrl: string;
  /** Sec-WebSocket-Protocol entries; the session token travels here, never in the URL. */
  protocols: string[];
  /** Absolute `origin + prefix` that serves `/s/<sid>/a/...`, without trailing slash. */
  assetBase: string;
  /** The viewer gave up reconnecting; the host should offer to reopen the session. */
  onFatal?(reason: EmbedFatalReason): void;
}

interface SocketLike {
  readonly readyState: number;
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  send(data: string): void;
  close(): void;
}

export const IDLE_CLOSE_CODE = 4408;
export const MAX_FAILED_CONNECTS = 3;

/**
 * Creates sockets with the subprotocol token and reports fatal conditions: an idle kick from the
 * gateway (close code 4408) or several connects in a row that never opened (expired token,
 * gateway down). Reconnection stays upstream's job otherwise.
 */
export function createEmbedSocketFactory(
  options: ViewerEmbedOptions,
  makeSocket: (url: string, protocols: string[]) => WebSocket = (url, protocols) => new WebSocket(url, protocols),
): (url: string) => SocketLike {
  let failedInARow = 0;
  let fatal = false;
  const raise = (reason: EmbedFatalReason): void => {
    if (fatal) return;
    fatal = true;
    options.onFatal?.(reason);
  };
  return () => {
    const socket = makeSocket(options.socketUrl, options.protocols);
    let opened = false;
    socket.addEventListener("open", () => {
      opened = true;
      failedInARow = 0;
    });
    socket.addEventListener("close", (event) => {
      if (event.code === IDLE_CLOSE_CODE) return raise("idle");
      if (!opened && ++failedInARow >= MAX_FAILED_CONNECTS) raise("unreachable");
    });
    return socket as unknown as SocketLike;
  };
}
