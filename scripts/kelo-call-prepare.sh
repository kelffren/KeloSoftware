#!/usr/bin/env bash
# Fetch only pinned Apache-2.0 assets. The Python preparer checks hashes and adapts
# three Embind wrappers; no upstream build scripts or executables run here.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for name in engine models; do
  git init -q "$tmp/$name"
  git -C "$tmp/$name" remote add origin https://github.com/ccoreilly/vosk-browser.git
done
git -C "$tmp/engine" fetch --depth 1 --filter=blob:none origin 4b8eb257503108d96819854d3984372903c2259e
git -C "$tmp/engine" checkout FETCH_HEAD -- examples/modern-vanilla/vosk.js COPYING NOTICE
git -C "$tmp/models" fetch --depth 1 --filter=blob:none origin a4b0d0fe60359e5ea9800f810f6b6f6c1d2b03c6
git -C "$tmp/models" checkout FETCH_HEAD -- models/vosk-model-small-en-us-0.15.tar.gz models/COPYING
python "$root/scripts/prepare-conversation-voice.py" --engine "$tmp/engine" --models "$tmp/models"
