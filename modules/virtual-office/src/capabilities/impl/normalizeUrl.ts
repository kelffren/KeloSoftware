// office.web.normalize-url implementation (loaded on demand). Same parser as the web browser address bar.
import { parseAddressInput } from '../../webBrowser/urlInput.ts';

export function run(params: { input: string }) {
  return parseAddressInput(params.input);
}
