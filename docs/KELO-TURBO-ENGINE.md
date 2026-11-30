# Turbo Engine rollout
Phase P0/P1: preserve previous complete static release, validate cached objects before navigation, fallback to previous complete release on missing cache objects, persist storage best effort, low priority idle prefetch of same-origin module navigation, local boot metrics.
No authenticated data is cached. No offline mutations or automatic message retries until server idempotency and authorization are verified.
Pending: browser integration tests, runtime boot-failure rollback, cache eviction, Delta Sync, Smart Queue, media, user-scoped offline storage. No measured speedup claimed.
Phase P2a: concurrent identical GET requests coalesce in memory; authorization headers separate keys; mutations never coalesce; no persistent response cache. CI test covers duplicate GET, separate authorization, POST and subsequent GET. Future uses: cursor-based CRM sync, viewport media loading, server idempotency keys, request priority scheduling, attachment compression, cross-tab invalidation. These are proposed, not implemented.

Phase P3a: noncritical offscreen image lazy loading and async decoding integrated in shared runtime. Optional photo compression utility preserves original when compression fails or increases size; not wired to upload flows pending attachment format verification. No customer data persisted. Browser performance tests pending.

Phase P3b: batch dynamically inserted image processing during idle periods (30 roots per batch), bound manifest request duration to 15 seconds. Browser verification pending.

Guardian phase 1: release publication is gated on manifest SHA, byte lengths, unique safe paths, complete static asset coverage, required boot files, HTML build identity and install icons. Existing request coalescing and syntax gates remain. Browser lifecycle and measured delta tests remain pending.

Guardian phase 2: mocked worker integration tests for initial staging, identical release zero asset downloads, corrupt release rejection, retry and previous release retention. Real browser lifecycle and runtime rollback still pending.

Self-healing: missing release objects now restore the ready pointer to the previous complete release, recording recovery metadata; if neither release is complete, the ready pointer is cleared. Reload attempts are throttled per tab and build. BroadcastChannel reduces redundant cross-tab staging polls; the service worker remains the authoritative staging lock. Added mocked rollback assertion. Business data sync and durable mutation queue remain unimplemented.

Smart Queue phase 1: shared bounded read scheduler integrated in both API clients, with at most four concurrent distinct reads and two retries on HTTP 502/503/504. Mutations and caller-abort requests bypass it. No offline mutation persistence or commercial delta sync yet.

Message Delta Sync phase 1: WhatsApp reads use inclusive timestamp cursor, ID deduplication, 1000-row bound and full reconciliation every minute or saturated delta. Account generation isolates scopes; logout clears memory. No persistent customer data. CRM and Connect delta remain pending.


DDD experiment: Node build-side content-defined chunking using a Gear-style rolling hash and SHA-256 verification. Tests cover insertion, identical content and corruption. Not yet integrated into production distribution; compare compressed transfer, metadata overhead and browser reconstruction before activation.

CI audit 2026-11-30: Deploy run 46327131913 and Inbox CI 46327131932 succeeded on main `278d60e` after the worker mock started cloning Cache Storage responses. Branch `turbo/fix-pages-and-engine` (`5264783`) was not on main. This integration keeps that fix and adds orphan eviction, boot quarantine, shared delta cursors, an uncertain-operation log that never resends WhatsApp or CRM mutations, cross-tab logout, a resource budget, admin diagnostics, and Connect photo preparation. Node tests listed in docs/TURBO-TEST-RESULTS.md passed locally. Browser timing and a live check of this commit are still open. Do not treat the weighted score as 100.

2026-11-30: main 7ebf659 CI and Pages succeeded (runs 46331568292, 46331568254). Fix eviction to retain assets referenced by live bound clients beyond the two rollback releases; add worker regression test. New commit CI pending. Storage cap remains soft for active releases; browser lifecycle verification pending.

Turbo workspace rollout: both CRM views share a windowed list and offload large comparisons to a short-lived worker. Inbox history mounts nearby pages and skips unchanged deltas. The main workspace opens Connect within the session. Idle module preload follows navigation usage. Reduced motion, constrained-device motion and network-aware photo sizing are respected. Admin diagnostics report long tasks and view-to-frame latency. Offline claims persist actor/opportunity IDs only and replay through the existing conflict-safe claim RPC. Drafts are tab-, actor-, account- and recipient-scoped. External sends require explicit user action.

DDD generates immutable content-addressed chunks for large JS/CSS. The service worker reuses the previous verified object, fetches missing parts only when estimated missing bytes are at most half and at most six requests, validates the final hash and falls back to the full object. First install uses whole assets. Cache distribution uses the existing Pages host. Measure compressed wire bytes and latency on real devices before attributing a speed gain.

Regression run 46336613707 on GitHub Actions: Chromium at 390 × 844 mounted 14 buttons for 1,000 synthetic opportunities, reached the last by keyboard, reconciled one offline claim once via mock RPC and opened Connect without a document navigation. The worker test reconstructed a 12,000-byte asset with a 4,000-byte chunk and rejected corruption. Gzip comparison on the Connect module (initial branch versus main 1125eed): 9,623 bytes full, 2,866 bytes for two gzip-compressed chunks plus 335 bytes compressed chunk metadata. This excludes HTTP overhead and is not a field timing. The delivery heuristic also checks raw missing bytes against the full gzip size because CDN compression of binary chunks is not guaranteed.

CRM action receipts deployed to the connected database. tests/commercial-crm.sql passed against it inside a rolled-back transaction, including one durable note event for a repeated request and rejection of a changed payload. Connect uses event-driven updates with lower-frequency reconciliation after a confirmed subscription.
