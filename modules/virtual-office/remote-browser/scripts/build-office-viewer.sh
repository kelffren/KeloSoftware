#!/usr/bin/env bash
# Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../LICENSE).
# KELO addition: builds the embeddable viewer and copies it where the office build picks it up
# (modules/virtual-office/public/remote-browser/viewer/ -> site/oficina/remote-browser/viewer/).
# Needs Node 22 + pnpm 9.15.9 (corepack enable). Run after changing packages/viewer or protocol.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
cd "$here"
pnpm install --frozen-lockfile
pnpm --filter @mirror/viewer build:embed
dest="$here/../public/remote-browser/viewer"
rm -rf "$dest"
mkdir -p "$dest"
cp -R packages/viewer/dist-embed/. "$dest/"
echo "viewer copied to $dest"
du -sh "$dest"
