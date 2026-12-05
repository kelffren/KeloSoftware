// Test-only fault injection: ?kelo-fault=radio (or tv, web, remote-browser, all) makes that tool throw on first render,
// to prove the error boundary keeps the office alive. Has no effect without the query parameter.
export function shouldInjectFault(toolId: string, search: string): boolean {
  const value = new URLSearchParams(search).get('kelo-fault');
  if (!value) return false;
  return value.split(',').some(v => v.trim() === toolId || v.trim() === 'all');
}
