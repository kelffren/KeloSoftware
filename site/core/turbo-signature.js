// One short-lived job per large CRM refresh. A failed worker falls back to the same comparator.
export async function signatureFor(result) {
  if (result[0].length + result[1].length < 250 || typeof Worker !== 'function') return JSON.stringify(result);
  let worker, timer;
  try {
    worker = new Worker(new URL('./turbo-signature-worker.js',import.meta.url));
    return await new Promise((resolve,reject) => {
      timer = setTimeout(() => reject(Error('Worker timeout')), 3000);
      worker.onmessage = event => resolve(event.data);
      worker.onerror = reject;
      worker.postMessage(result);
    });
  } catch { return JSON.stringify(result); }
  finally { clearTimeout(timer); worker?.terminate(); }
}
