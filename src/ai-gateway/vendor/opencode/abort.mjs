// OpenCode MIT © 2025 opencode. See adjacent LICENSE or LICENSE.txt.
// https://github.com/anomalyco/opencode/blob/5b2875caf8c39163786e06fdcbad434b052fed55/packages/util/src/abort.ts
// `controller.abort()` makes a new DOMException that records the caller's stack, and V8 keeps every frame's function
// and closure alive until something reads `.stack`. Aborting from a Solid cleanup or update then pins the whole batch
// it ran in, disposed computations and detached DOM included, for as long as the signal is reachable. This reason is
// made once, so its stack holds only this module's load.
const reason = new DOMException("signal is aborted without reason", "AbortError")

export function abort(controller) {
  controller?.abort(reason)
}
