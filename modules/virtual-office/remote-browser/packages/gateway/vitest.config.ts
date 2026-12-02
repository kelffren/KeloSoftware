/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../LICENSE).
 * KELO addition: pins the vitest root to this package. Without it, vitest walks up and picks
 * modules/virtual-office/vite.config.ts (the office's own Vite config) because this tree is vendored below it.
 */
import { defineConfig } from "vitest/config";

export default defineConfig({});
