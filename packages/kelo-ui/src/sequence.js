// Timed text sequence for long waits ("calentando…" → "preparando…" → "tardando más de lo normal…"),
// adapted from Mentingo LoaderWithTextSequence.tsx @ e09759f02 (MIT): each step shows for `time` ms, a time of 0 stays.
/**
 * @param {Array<{ time: number; text: string }>} steps
 * @param {(text: string) => void} onText
 * @param {{ setTimer?: typeof setTimeout; clearTimer?: typeof clearTimeout }} [timers]
 * @returns {() => void} stop
 */
export function runTextSequence(steps, onText, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let index = 0, handle = null, stopped = false;
  const show = () => {
    const step = steps[index];
    if (!step || stopped) return;
    onText(step.text);
    if (step.time > 0 && index + 1 < steps.length) handle = setTimer(() => { index += 1; show(); }, step.time);
  };
  show();
  return () => { stopped = true; if (handle !== null) clearTimer(handle); };
}
