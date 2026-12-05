# KELO Million Capability Architecture
2026-12-05 — founder target: one million addressable capabilities, not simultaneous execution. Not a verified capacity claim.

## Architecture
Persistent indexed catalog (namespace, ID, version, adapter, permissions, resource class, input/output schema); paginated discovery and bounded hot cache. Do not register/import every implementation at startup. Router resolves exact ID and checks authorization, validates input, and dispatches to bounded queues. Separate worker processes for CPU-heavy/native/Python code; timeouts, cancellation, memory limits, backpressure, circuit breakers and worker recycling. No unbounded queues or automatic remote code execution. Shared adapters, versioned contracts, dependency graph and cycle detection. Tenant isolation and audit. Existing registry is a prototype, not million-scale implementation.

## Acceptance
Generate one million synthetic metadata entries (not implementations); measure indexed lookup p50/p95/p99, startup time, RSS, cache bounds, throughput, overload rejection and recovery on target hardware (8 GB). Verify one failed worker cannot crash core, no cross-tenant access, and cold capabilities are not loaded. Report environment and results; no claim until measured. Benchmark goals provisional: p95 local indexed lookup <50ms, bounded cache 1000 entries, two heavy workers maximum initially subject to RAM budget. No new spend.

## Commercial and constitution
Founder and small businesses benefit from lower maintenance cost and reliability; indirect value, no new charge. Preserve free functional edition and licenses. KPI memory, latency, failure isolation and reuse rate. Risks catalog consistency, dependency conflicts, resource exhaustion. Next: persistent catalog, worker supervisor and benchmark.
