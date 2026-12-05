// Local, deterministic adapter (no network, no model). Useful offline and in tests; it does NOT pretend to be an LLM:
// it returns an extractive draft of the prompt and labels itself model "local-template".
export function localTemplateAdapter({ priority = 0, maxWords = 60 } = {}) {
  return {
    id: 'local-template',
    priority,
    async run(params) {
      const words = String(params.prompt).replace(/\s+/g, ' ').trim().split(' ');
      const limit = Math.min(maxWords, params.maxTokens ?? maxWords);
      const text = words.slice(0, limit).join(' ') + (words.length > limit ? '…' : '');
      return { text, model: 'local-template' };
    },
  };
}
