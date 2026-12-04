# KELO AI Gateway v0.1
Local-only CLI/library, independent of production CRM and remote power. Inspired by OpenCode's separation of providers and models; no copied private endpoints. Node >=22.13; no new dependencies.

## Start on the owner's computer
Install Ollama and pull a model appropriate to the machine. Set KELO_OLLAMA_MODEL to its exact installed ID. Run:
```powershell
$env:KELO_OLLAMA_MODEL = "qwen2.5:3b"
'{"prompt":"Responde hola"}' | node scripts/kelo-ai.mjs ask
node scripts/kelo-ai.mjs list
```
For external public/synthetic prompts only: create an authorized OpenRouter API key, set KELO_OPENROUTER_KEY outside Git, set KELO_FREE_MODELS to comma-separated exact :free IDs from list, in desired priority order. Never enable automatic top-ups; use a dedicated no-credit account/key if supported and verify provider terms. Set sensitivity to public explicitly in stdin JSON. Do not send customer conversations, credentials or private code. Privacy policy and free availability must be verified by operator before approval. Catalog pricing is a guard, not a guarantee of billing; no paid model fallback, unknown pricing rejected. No account rotation or quota bypass. The catalog request carries no prompt or key.

## Integration contract
Import createGateway from src/ai-gateway/router.mjs; call complete({prompt, sensitivity, preferLocal, maxTokens}). Default private: local only. The caller must classify input reliably; do not let the model self-authorize external disclosure. Return status ok/pending/blocked, provider/model/text when successful, and sanitized attempts. Up to 3 approved external models; 60-second in-process cooldown on 429. No persistent queue, account quota visibility, tool execution, phone bridge or OpenCode SDK integration yet. Do not expose this CLI over a public HTTP route. A director can call it as a tool only after authenticated owner policy checks.

## Tests
node --test tests/ai-gateway.test.mjs
Tests use mocked network responses only. Live Ollama/OpenRouter and Windows integration require owner setup.

## Live verification
Run `node scripts/kelo-ai-live.mjs` with local Ollama running and installed `smollm2:135m` (or KELO_OLLAMA_MODEL). It fails unless a real nonempty response returns. The `KELO AI live smoke` workflow starts CPU Ollama and runs it without credentials. The separate `scripts/kelo-opencode-probe.mjs` uses the official CLI in an isolated Linux temporary profile and only a fixed synthetic prompt on explicitly documented free DeepSeek. It never uses existing credentials; if anonymous access is unavailable, the job fails and reports that fact. The probe is not an authenticated production adapter. No paid fallback. Docs: https://opencode.ai/docs/console/models/ and https://opencode.ai/docs/console/api/inference/.

## Local chat
With Node 22 and Ollama running, execute `ollama pull smollm2:135m`, then `node scripts/kelo-ai-ui.mjs`; open http://127.0.0.1:8787 on the same computer. Set KELO_OLLAMA_MODEL to choose another installed model. This UI is loopback only, has a per-process token, denies cross-origin requests, and forces local inference. It does not execute commands or connect the phone. CI run 47262039009 proved live Ollama inference; OpenCode anonymous access failed. Official docs https://opencode.ai/docs/models/ explain account connection is needed for provider access; do not bypass this or authorize payment. 
