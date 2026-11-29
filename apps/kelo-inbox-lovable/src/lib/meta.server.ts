// Server-only helpers for Meta Graph API (WhatsApp Cloud + Marketing). Never import from components.
export const GRAPH = "https://graph.facebook.com/v27.0";
export const OWNER_EMAIL = (process.env.KELO_OWNER_EMAIL ?? "").trim().toLowerCase();
export const PROJECT_ID = "f9010378-c69e-4d38-a93d-68a309bc5de6";
export const WEBHOOK_PATH = "/api/public/meta/webhook";

export class GraphError extends Error {
  constructor(public status: number, message: string, public code?: number) {
    super(message);
  }
}

export async function graph<T = Record<string, unknown>>(
  path: string,
  token: string,
  init?: { method?: string; body?: unknown; query?: Record<string, string> },
): Promise<T> {
  const url = new URL(GRAPH + path);
  for (const [k, v] of Object.entries(init?.query ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    ...(init?.body ? { body: JSON.stringify(init.body) } : {}),
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    /* non-json */
  }
  if (!res.ok || json["error"]) {
    const err = (json["error"] ?? {}) as { message?: string; code?: number; error_user_msg?: string };
    throw new GraphError(
      res.status,
      `Meta (${res.status}${err.code ? `, código ${err.code}` : ""}): ${err.error_user_msg ?? err.message ?? text.slice(0, 300)}`,
      err.code,
    );
  }
  return json as T;
}

export async function hmacSha256Hex(secret: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function randomToken(bytes = 24): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function webhookUrls() {
  return {
    preview: `https://project--${PROJECT_ID}-dev.lovable.app${WEBHOOK_PATH}`,
    production: `https://project--${PROJECT_ID}.lovable.app${WEBHOOK_PATH}`,
  };
}

export const SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;
export function windowOpen(lastInbound: string | null, now = Date.now()): boolean {
  if (!lastInbound) return false;
  return now - new Date(lastInbound).getTime() < SERVICE_WINDOW_MS;
}
