// office.tool.open implementation (loaded on demand). Dispatches a DOM event the office App listens to.
import { OPEN_TOOL_EVENT, type OpenToolDetail } from '../openToolEvent.ts';

export function run(params: OpenToolDetail) {
  if (typeof window === 'undefined') throw Object.assign(new Error('office.tool.open needs a browser window'), { retryable: false });
  window.dispatchEvent(new CustomEvent<OpenToolDetail>(OPEN_TOOL_EVENT, { detail: params }));
  return { opened: params.tool };
}
