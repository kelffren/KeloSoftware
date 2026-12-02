# Phone drag performance — 2026-12-01

Baseline (static source inspection, not a device trace): each qualifying pointermove reads offsetWidth and writes left/top. This can force synchronous layout after earlier writes. Change: cache width at pointerdown, coalesce position writes in requestAnimationFrame, flush pending position on pointerup/cancel/lost capture. No changes to resize or office engine.

Static comparison: offsetWidth reads per qualifying move: 1 → 0; scheduled position updates: one per event → at most one pending per animation frame, plus final flush. FPS, INP, LCP, CLS, battery and memory not measured. Targets: 60 FPS / 16.7ms, INP <=200ms, LCP <=2.5s, CLS <=0.1.

Validation plan: compare same drag path on physical iPhone Safari and installed PWA using Web Inspector; verify bounds, rapid release before frame, cancellation, long press menu, double tap maximize, buttons and resize. Record frame durations and layout events; repeat with chat open. Desktop/emulation is not device evidence. No device test performed yet.

Reference: https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing
