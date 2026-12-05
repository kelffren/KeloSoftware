# KELO PDF Engine — 2026-12-05

## Source analysis
PdfCraft workspace Cargo.toml identifies independent crates: engine, render, organize, annotate (annot), edit, create, forms, sign, redact, OCR, optimize, audit, compare, export and automation. Pinned craft-libs external git dependencies and Rust 1.95 add build and license review requirements. Preserve original bytes, encapsulate mutations, cap undo history and load features on demand. EmbedPDF LICENSING.md identifies Apache-2.0 SDK packages; FCL server and brand/web content excluded. SDK rendering/plugin APIs require inspection before implementing adapter. No claim that these upstream engines run in this pilot.

## Implemented
Local browser adapter using pdf-lib 1.17.1 (MIT, CDN-loaded on demand), creation, page operations, text overlay, image insertion, export and snapshot undo. Temporary share service uses authenticated upload, 256-bit random token, expiry, revocation, 5 MB/file, 32 MB total, max four shares/user. Memory-only storage deliberately avoids new infrastructure, restart invalidates links. No original text replacement, cryptographic signatures, OCR or redaction claimed. Browser-native PDF preview may vary by iOS. Next: vendor reviewed dependency, dedicated render adapter, persistent private storage and enforce download expiry server-side.

## Business and tests
Buyer: sellers and entrepreneurs. Free local editing lowers document handling friction; managed storage or team workflows potential paid value, no pricing approved. KPI elapsed time to edit and share, successful downloads, expired link denial. No costs activated. Local node test expiry/ownership/limits passed; syntax checks passed; browser/Render deployment and integration pending.
