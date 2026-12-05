import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {mountP2P} from '../src/p2p.mjs';

test('authenticated signaling refuses outsiders, uploads, replay and revoked sessions', async t => {
  const app = express();
  mountP2P(app, {ownerId: 'owner', lookupUser: async token => token === 'owner-token' ? {id: 'owner', app_metadata: {kelo_admin: true}} : {id: 'other', app_metadata: {kelo_admin: true}}});
  const server = app.listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}/p2p-api/v1`;
  const post = async (path, body, token = 'owner-token') => {
    const r = await fetch(base + path, {method: 'POST', headers: {'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})}, body: JSON.stringify(body)});
    return {status: r.status, body: await r.json()};
  };
  assert.equal((await post('/sessions', {}, '')).status, 401);
  assert.equal((await post('/sessions', {}, 'outsider')).status, 403);
  const session = (await post('/sessions', {})).body;
  assert.ok(session.hostToken);
  assert.equal((await post('/sessions/authorize', {sessionId: session.sessionId, code: session.code}, 'outsider')).status, 403);
  const viewer = (await post('/sessions/authorize', {sessionId: session.sessionId, code: session.code})).body;
  assert.ok(viewer.viewerToken);
  assert.equal((await post('/sessions/authorize', {sessionId: session.sessionId, code: session.code})).status, 403);
  assert.equal((await post('/signals', {token: session.hostToken, type: 'file', payload: 'private'})).status, 400);
  assert.equal((await post('/signals', {token: session.hostToken, type: 'hello', payload: {file: 'private'}})).status, 400);
  assert.equal((await post('/files', {file: 'private'})).status, 404);
  assert.equal((await post('/signals', {token: session.hostToken, type: 'offer', payload: {type: 'offer', sdp: 'x'.repeat(70000)}})).status, 413);
  assert.equal((await post('/signals', {token: viewer.viewerToken, type: 'offer', payload: {type: 'offer', sdp: 'v=0'}})).status, 409);
  assert.equal((await post('/signals', {token: session.hostToken, type: 'offer', payload: {type: 'offer', sdp: 'v=0'}})).status, 202);
  const inbox = await post('/signals/pull', {token: viewer.viewerToken, since: 0});
  assert.equal(inbox.body.messages.length, 1);
  assert.equal((await post('/revoke', {hostToken: viewer.viewerToken})).status, 403);
  assert.equal((await post('/revoke', {hostToken: session.hostToken})).body.ok, true);
  assert.equal((await post('/signals/pull', {token: viewer.viewerToken, since: 0})).body.state, 'revoked');
  assert.equal((await post('/signals', {token: viewer.viewerToken, type: 'ice', payload: {candidate: ''}})).status, 409);
});
