import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuestInvites } from './guest-invites.mjs';

test('guest invitations are scoped, single use and expire', () => {
  let time = 1000;
  const store = createGuestInvites({ now: () => time });
  const invite = store.issue({ issuerId: 'staff', room: 'private', minutes: 30 });
  assert.equal(store.redeem(invite.token, 'other'), null);
  assert.equal(store.redeem(invite.token, 'private').role, 'guest');
  assert.equal(store.redeem(invite.token, 'private'), null);
  assert.equal(store.active(invite.id), true);
  time += 30 * 60000;
  assert.equal(store.active(invite.id), false);
});
test('only issuer can revoke invitation', () => {
  const store = createGuestInvites();
  const invite = store.issue({ issuerId: 'staff', room: 'private' });
  assert.equal(store.revoke(invite.id, 'other'), false);
  assert.equal(store.revoke(invite.id, 'staff'), true);
  assert.equal(store.redeem(invite.token, 'private'), null);
});
