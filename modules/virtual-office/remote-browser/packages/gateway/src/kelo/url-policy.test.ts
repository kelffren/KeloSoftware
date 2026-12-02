/** Copyright 2026 KELO. Apache-2.0. */
import { describe, expect, it } from "vitest";

import { assertAllowedUrl, BlockedUrlError, isNonPublicAddress } from "./url-policy";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
const reasonOf = async (url: string, kind: "navigation" | "subrequest" = "navigation", lookup = publicLookup) => {
  try {
    await assertAllowedUrl(url, kind, { lookup });
    return "allowed";
  } catch (error) {
    return error instanceof BlockedUrlError ? error.reason : "other";
  }
};

describe("isNonPublicAddress", () => {
  it.each([
    "0.0.0.0", "127.0.0.1", "127.255.255.254", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1",
    "169.254.169.254", "100.64.0.1", "100.127.255.255", "192.0.0.1", "198.18.0.1", "224.0.0.1", "255.255.255.255",
    "::", "::1", "fe80::1", "fc00::1", "fd12:3456::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:7f00:1",
    "::ffff:10.0.0.1", "::127.0.0.1", "64:ff9b::a00:1", "2001:db8::1", "[::1]",
  ])("blocks %s", (address) => expect(isNonPublicAddress(address)).toBe(true));

  it.each(["8.8.8.8", "93.184.216.34", "172.15.0.1", "172.32.0.1", "100.63.255.255", "2606:4700:4700::1111", "::ffff:8.8.8.8"])(
    "allows %s",
    (address) => expect(isNonPublicAddress(address)).toBe(false),
  );
});

describe("assertAllowedUrl", () => {
  it("allows ordinary public http(s) pages", async () => {
    expect(await reasonOf("https://example.com/path?q=1")).toBe("allowed");
    expect(await reasonOf("http://example.com")).toBe("allowed");
    expect(await reasonOf("about:blank")).toBe("allowed");
  });

  it.each([
    "file:///etc/passwd", "chrome://settings", "chrome-untrusted://x", "javascript:alert(1)", "view-source:https://example.com",
    "ftp://example.com", "data:text/html,<h1>x</h1>", "blob:https://example.com/abc", "devtools://devtools/bundled/inspector.html",
    "chrome-extension://abc/page.html", "filesystem:https://example.com/temporary/x", "about:srcdoc",
  ])("blocks scheme in navigation: %s", async (url) => expect(await reasonOf(url)).toBe("scheme"));

  it("blocks credentials in the URL", async () => {
    expect(await reasonOf("https://user:pass@example.com/")).toBe("credentials");
    expect(await reasonOf("https://user@example.com/")).toBe("credentials");
  });

  it.each([
    "http://localhost:3001/", "http://LOCALHOST/", "http://localhost./", "http://app.localhost/", "http://printer.local/",
    "http://metadata.google.internal/computeMetadata/v1/", "http://db.internal/", "http://router/", "http://intranet/",
    "http://nas.lan/", "http://x.home.arpa/",
  ])("blocks internal names: %s", async (url) => expect(await reasonOf(url)).toBe("private-name"));

  it.each([
    "http://127.0.0.1:8080/", "http://0.0.0.0/", "http://169.254.169.254/latest/meta-data/", "http://10.0.0.5/", "http://192.168.0.1/",
    "http://[::1]/", "http://[fe80::1]/", "http://[::ffff:127.0.0.1]/",
    // WHATWG URL normalises these exotic encodings to dotted quads before the check.
    "http://2130706433/", "http://0x7f.1/", "http://017700000001/", "http://127.1/", "http://0/",
  ])("blocks private literals and their encodings: %s", async (url) => expect(await reasonOf(url)).toBe("private-address"));

  it("blocks hostnames that resolve to private addresses (any of the answers)", async () => {
    const rebinding = async () => [
      { address: "93.184.216.34", family: 4 },
      { address: "127.0.0.1", family: 4 },
    ];
    expect(await reasonOf("https://evil.example.com/", "navigation", rebinding)).toBe("private-address");
    const v6 = async () => [{ address: "::1", family: 6 }];
    expect(await reasonOf("https://evil.example.com/", "navigation", v6)).toBe("private-address");
  });

  it("fails closed when the host cannot be resolved", async () => {
    const none = async () => [];
    const boom = async () => {
      throw new Error("ENOTFOUND");
    };
    expect(await reasonOf("https://nope.example.com/", "navigation", none)).toBe("unresolvable");
    expect(await reasonOf("https://nope.example.com/", "navigation", boom as never)).toBe("unresolvable");
  });

  it("rejects garbage", async () => {
    expect(await reasonOf("not a url")).toBe("invalid-url");
    expect(await reasonOf("")).toBe("invalid-url");
  });

  it("lets sub-requests use data:/blob:/about:blank and websockets, but never file:", async () => {
    expect(await reasonOf("data:image/png;base64,AAAA", "subrequest")).toBe("allowed");
    expect(await reasonOf("blob:https://example.com/abc", "subrequest")).toBe("allowed");
    expect(await reasonOf("wss://example.com/socket", "subrequest")).toBe("allowed");
    expect(await reasonOf("ws://127.0.0.1:9222/devtools", "subrequest")).toBe("private-address");
    expect(await reasonOf("file:///etc/passwd", "subrequest")).toBe("scheme");
  });

  it("only skips the address checks with the explicit test switch, never the scheme checks", async () => {
    await expect(assertAllowedUrl("http://127.0.0.1:9/", "navigation", { allowPrivateNetwork: true })).resolves.toBeInstanceOf(URL);
    await expect(assertAllowedUrl("file:///etc/passwd", "navigation", { allowPrivateNetwork: true })).rejects.toBeInstanceOf(BlockedUrlError);
  });
});
