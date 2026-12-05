#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node --experimental-default-type=module --check site/app.js
node --experimental-default-type=module tests/modular-core.mjs
node --experimental-default-type=module tests/modular-analytics.mjs

node --experimental-default-type=module tests/session-storage.mjs

node --experimental-default-type=module tests/token-renewal.mjs

node --experimental-default-type=module tests/navigation.mjs

node --experimental-default-type=module tests/auth-state.mjs

node --experimental-default-type=module tests/module-boundaries.mjs

node --experimental-default-type=module tests/workspace-directory.mjs

node --test tests/ai-sales-coach.test.mjs
