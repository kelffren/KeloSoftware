/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../LICENSE).
 * KELO addition: builds the embeddable viewer (embed.html) with relative URLs so it can be
 * served from any sub-path (GitHub Pages: /KeloSoftware/oficina/remote-browser/viewer/).
 * Output: dist-embed/ -> copied to modules/virtual-office/public/remote-browser/viewer/ by
 * remote-browser/scripts/build-office-viewer.sh.
 */
import preact from "@preact/preset-vite";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [preact()],
  build: {
    outDir: "dist-embed",
    emptyOutDir: true,
    rollupOptions: { input: resolve(import.meta.dirname, "embed.html") },
  },
});
