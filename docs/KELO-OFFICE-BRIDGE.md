# KELO Office Bridge
Canonical source: modules/virtual-office. Offline and online use the same Vite output in site/oficina. Offline uses localOffice; online uses the original WebSocket server. Do not copy the upstream engine again.
Offline URL: /oficina/?offline=1&play=1&room=kelo
Online URL on isolated Render: /?online=1&room=kelo&play=1
Grok owns shared gameplay changes; ChatGPT owns deployment and online adapters. Both use PRs, never overwrite the other branch. Promote reviewed commits only after shared build and browser tests. Do not migrate local test data into production.
Render build: bash scripts/office-bridge-build.sh
Render start: node scripts/office-bridge-start.mjs
Keep current live deployment until candidate checks pass. Free plan only. No production credentials in preview.
