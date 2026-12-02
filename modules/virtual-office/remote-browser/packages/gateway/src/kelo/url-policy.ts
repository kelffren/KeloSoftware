/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: destination policy for the SHARED browser (SSRF defence).
 *
 * Upstream only rejects private targets in the asset proxy and leaves browser egress to an
 * operator-installed firewall. The shared office browser is reachable by every office member, so
 * the gateway also refuses, before Chromium sends anything:
 *   - schemes other than http(s) (file:, chrome:, javascript:, view-source:, ftp:, ...);
 *   - URLs with embedded credentials;
 *   - localhost / intranet-style names and every IPv4/IPv6 literal in a non-public range;
 *   - hostnames that RESOLVE to a non-public address (checked per request, see egress-guard.ts).
 * DNS rebinding between this check and Chromium's own lookup is a known residual risk; keep the
 * container-level egress policy (deploy/egress-policy.sh) as the second layer.
 */
import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

export type BlockReason = "scheme" | "credentials" | "invalid-url" | "private-name" | "private-address" | "unresolvable";

export class BlockedUrlError extends Error {
  readonly reason: BlockReason;
  constructor(reason: BlockReason, message: string) {
    super(message);
    this.name = "BlockedUrlError";
    this.reason = reason;
  }
}

export interface ResolvedAddress {
  address: string;
  family: number;
}
export type HostLookup = (hostname: string) => Promise<readonly ResolvedAddress[]>;

export interface UrlPolicyOptions {
  lookup?: HostLookup;
  /** TEST ONLY switch, see config.ts. */
  allowPrivateNetwork?: boolean;
}

const BLOCKED_SUFFIXES = [".localhost", ".local", ".localdomain", ".internal", ".lan", ".home.arpa", ".intranet", ".corp"];
const BLOCKED_NAMES = new Set(["localhost", "metadata", "metadata.google.internal", "instance-data"]);

const defaultLookup: HostLookup = (hostname) => dnsLookup(hostname, { all: true, verbatim: true });

function unbracket(host: string): string {
  return host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
}

/** True for loopback, private, link-local, CGNAT, "this network", multicast, reserved, benchmarking, doc ranges. */
export function isNonPublicAddress(input: string): boolean {
  const address = unbracket(input).toLowerCase();
  const family = isIP(address);
  if (family === 4) return isNonPublicIpv4(address.split(".").map(Number));
  if (family === 6) return isNonPublicIpv6(address);
  return false;
}

function isNonPublicIpv4(p: number[]): boolean {
  const [a, b, c] = [p[0]!, p[1]!, p[2]!];
  return (
    a === 0 || // "this network", and 0.0.0.0 reaches localhost on Linux
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local + cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) || // IETF protocol assignments
    (a === 192 && b === 0 && c === 2) || // TEST-NET-1
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) || // benchmarking
    (a === 198 && b === 51 && c === 100) || // TEST-NET-2
    (a === 203 && b === 0 && c === 113) || // TEST-NET-3
    a >= 224 // multicast, reserved, broadcast
  );
}

function isNonPublicIpv6(address: string): boolean {
  const words = parseIpv6(address);
  if (words === undefined) return true; // unparseable: fail closed
  if (words.every((w) => w === 0)) return true; // ::
  if (words.slice(0, 7).every((w) => w === 0) && words[7] === 1) return true; // ::1
  const first = words[0]!;
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((first & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local (deprecated)
  if ((first & 0xff00) === 0xff00) return true; // multicast
  if (first === 0x2001 && words[1] === 0x0db8) return true; // documentation
  // IPv4-mapped (::ffff:a.b.c.d), IPv4-compatible (::a.b.c.d) and NAT64 (64:ff9b::/96) embed an IPv4 address.
  const mapped = words.slice(0, 5).every((w) => w === 0) && (words[5] === 0xffff || words[5] === 0);
  const nat64 = first === 0x0064 && words[1] === 0xff9b && words.slice(2, 6).every((w) => w === 0);
  if (mapped || nat64) {
    return isNonPublicIpv4([words[6]! >> 8, words[6]! & 0xff, words[7]! >> 8, words[7]! & 0xff]);
  }
  return false;
}

function parseIpv6(address: string): number[] | undefined {
  let text = address;
  const zone = text.indexOf("%");
  if (zone >= 0) text = text.slice(0, zone);
  // Dotted-quad tail (::ffff:1.2.3.4) -> two hextets.
  const dotted = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted) {
    const quad = dotted[2]!.split(".").map(Number);
    if (quad.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return undefined;
    text = `${dotted[1]}${((quad[0]! << 8) | quad[1]!).toString(16)}:${((quad[2]! << 8) | quad[3]!).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return undefined;
  const side = (s: string): number[] | undefined => {
    if (s === "") return [];
    const out: number[] = [];
    for (const part of s.split(":")) {
      if (!/^[0-9a-f]{1,4}$/.test(part)) return undefined;
      out.push(Number.parseInt(part, 16));
    }
    return out;
  };
  const left = side(halves[0]!);
  const right = halves.length === 2 ? side(halves[1]!) : [];
  if (left === undefined || right === undefined) return undefined;
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return undefined;
  return [...left, ...Array.from({ length: missing }, () => 0), ...right];
}

function hostnameIsBlockedName(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (BLOCKED_NAMES.has(host)) return true;
  if (BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;
  // Single-label names (http://router/, http://intranet/) resolve through search domains inside private networks.
  return isIP(unbracket(host)) === 0 && !host.includes(".");
}

/**
 * Validate a URL a viewer asked to open (or a sub-request Chromium is about to make).
 * `kind: "navigation"` requires http(s); `"subrequest"` also lets data:/blob:/about:blank through
 * because they never touch the network.
 */
export async function assertAllowedUrl(
  raw: string,
  kind: "navigation" | "subrequest",
  options: UrlPolicyOptions = {},
): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BlockedUrlError("invalid-url", "invalid URL");
  }
  const scheme = url.protocol;
  if (kind === "subrequest" && (scheme === "data:" || scheme === "blob:" || raw === "about:blank")) return url;
  if (kind === "navigation" && raw === "about:blank") return url;
  const web = scheme === "http:" || scheme === "https:" || (kind === "subrequest" && (scheme === "ws:" || scheme === "wss:"));
  if (!web) throw new BlockedUrlError("scheme", `scheme ${scheme} is not allowed`);
  if (url.username !== "" || url.password !== "") {
    throw new BlockedUrlError("credentials", "URLs with embedded credentials are not allowed");
  }
  if (options.allowPrivateNetwork === true) return url;

  const hostname = unbracket(url.hostname);
  if (hostname === "") throw new BlockedUrlError("invalid-url", "missing host");
  if (isIP(hostname) !== 0) {
    if (isNonPublicAddress(hostname)) throw new BlockedUrlError("private-address", "address is not public");
    return url;
  }
  if (hostnameIsBlockedName(hostname)) throw new BlockedUrlError("private-name", "internal host names are not allowed");

  let addresses: readonly ResolvedAddress[];
  try {
    addresses = await (options.lookup ?? defaultLookup)(hostname);
  } catch {
    throw new BlockedUrlError("unresolvable", "host could not be resolved");
  }
  if (addresses.length === 0) throw new BlockedUrlError("unresolvable", "host resolved to no address");
  if (addresses.some(({ address }) => isNonPublicAddress(address))) {
    throw new BlockedUrlError("private-address", "host resolves to a non-public address");
  }
  return url;
}
