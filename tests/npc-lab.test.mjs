import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizeNpcChat, parseNpcReply, buildNpcMessages, mountNpcLab} from '../src/ai-gateway/npc-lab.mjs';

function app() {
  const routes = new Map();
  return {
    get(path, fn) { routes.set('GET ' + path, fn); },
    post(path, fn) { routes.set('POST ' + path, fn); },
    async call(method, path, {origin = '', body = {}, ip = '203.0.113.9'} = {}) {
      let status = 200;
      let payload;
      const req = {
        body,
        ip,
        socket: {remoteAddress: ip},
        get(name) { return name === 'origin' ? origin : ''; },
      };
      const res = {
        set() {},
        status(code) { status = code; return this; },
        json(data) { payload = data; return this; },
      };
      await routes.get(method + ' ' + path)(req, res);
      return {status, payload};
    },
  };
}

const env = {
  KELO_AI_GROQ_KEY: 'test-key',
  KELO_AI_GROQ_MODEL: 'llama-test',
  KELO_AI_GROQ_FREE_APPROVED: '1',
};

test('sanitize keeps the game contract and drops markup', () => {
  const chat = sanitizeNpcChat({userMessage: '  hi <there>  ', npcName: 'Mina', persona: {personality: 'wry'}});
  assert.equal(chat.userMessage, 'hi there');
  assert.equal(chat.persona.personality, 'wry');
  assert.throws(() => sanitizeNpcChat({userMessage: '   '}), /empty message/);
});

test('parse accepts fenced JSON and plain dialogue', () => {
  const fenced = parseNpcReply('```json\n{"reply":"Hello traveler","suggestions":["Ask about the cafe"],"emotion":"happy","farewell":false}\n```', 'groq/llama-test');
  assert.equal(fenced.reply, 'Hello traveler');
  assert.equal(fenced.emotion, 'happy');
  assert.equal(fenced.suggestions.length, 1);
  const plain = parseNpcReply('The well is east of the square.', 'groq/llama-test');
  assert.equal(plain.reply, 'The well is east of the square.');
  assert.equal(plain.action.type, 'none');
});

test('prompt does not include the provider key', () => {
  const messages = buildNpcMessages(sanitizeNpcChat({userMessage: 'Where is the cafe?', npcName: 'Mina'}));
  assert.match(messages[1].content, /Where is the cafe/);
  assert.equal(JSON.stringify(messages).includes('test-key'), false);
});

test('POST returns the mocked provider reply and hides the key', async () => {
  const server = app();
  const seen = [];
  mountNpcLab(server, {
    env,
    fetcher: async (url, options) => {
      seen.push({url, auth: options.headers.Authorization});
      return {ok: true, json: async () => ({choices: [{message: {content: '{"reply":"The cafe is beside the well.","suggestions":["Thanks","Who runs it?","Goodbye"],"emotion":"neutral","farewell":false}'}}]})};
    },
  });
  const result = await server.call('POST', '/lab-api/npc-chat', {body: {userMessage: 'Where is the cafe?', npcName: 'Mina'}});
  assert.equal(result.status, 200);
  assert.equal(result.payload.reply, 'The cafe is beside the well.');
  assert.equal(result.payload.model, 'groq/llama-test');
  assert.equal(JSON.stringify(result.payload).includes('test-key'), false);
  assert.equal(seen[0].auth, 'Bearer test-key');
  assert.match(seen[0].url, /^https:\/\/api\.groq\.com\//);
});

test('foreign websites are rejected and a missing provider is not simulated', async () => {
  const server = app();
  mountNpcLab(server, {env: {}, fetcher: async () => { throw Error('should not be called'); }});
  const blocked = await server.call('POST', '/lab-api/npc-chat', {origin: 'https://evil.example', body: {userMessage: 'hi'}});
  assert.equal(blocked.status, 403);
  const missing = await server.call('GET', '/lab-api/npc-chat');
  assert.equal(missing.status, 200);
  assert.equal(missing.payload.ready, false);
  const post = await server.call('POST', '/lab-api/npc-chat', {body: {userMessage: 'hi'}});
  assert.equal(post.status, 503);
  assert.equal(post.payload.error, 'no configured provider');
});

test('the same IP cannot exceed eight chats in ten minutes', async () => {
  const server = app();
  let clock = Date.parse('2026-12-09T00:00:00Z');
  mountNpcLab(server, {
    env,
    now: () => clock,
    fetcher: async () => ({ok: true, json: async () => ({choices: [{message: {content: '{"reply":"Yes."}'}}]})}),
  });
  for (let i = 0; i < 8; i++) {
    const ok = await server.call('POST', '/lab-api/npc-chat', {body: {userMessage: 'hi ' + i}});
    assert.equal(ok.status, 200);
  }
  const limited = await server.call('POST', '/lab-api/npc-chat', {body: {userMessage: 'again'}});
  assert.equal(limited.status, 429);
});
