// Adapter for any OpenAI-compatible /v1/chat/completions endpoint (e.g. a local Ollama or llama.cpp server: free, no key).
// The key, if any, is injected by the host at runtime; nothing is stored here.
export function openAiCompatibleAdapter({ baseUrl, model, apiKey = null, fetchImpl = globalThis.fetch, priority = 10, id = 'openai-compatible' }) {
  if (!baseUrl || !model) throw new TypeError('baseUrl and model are required');
  const url = baseUrl.replace(/\/$/, '') + '/v1/chat/completions';
  return {
    id,
    priority,
    async run(params, { signal } = {}) {
      const messages = [...(params.system ? [{ role: 'system', content: params.system }] : []), { role: 'user', content: params.prompt }];
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) },
        body: JSON.stringify({ model, messages, max_tokens: params.maxTokens ?? 512, stream: false }),
        signal,
      });
      if (!res.ok) throw Object.assign(new Error(`provider HTTP ${res.status}`), { retryable: res.status >= 500 || res.status === 429 });
      const body = await res.json();
      const text = body?.choices?.[0]?.message?.content;
      if (typeof text !== 'string') throw new Error('provider returned no text');
      return { text, model: body.model ?? model };
    },
  };
}
