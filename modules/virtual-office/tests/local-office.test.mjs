import assert from 'node:assert/strict';
import test from 'node:test';
import { SPAWN } from '../shared/office-world.js';
import { getOfficeSeats } from '../shared/office-seats.js';
import { createLocalOffice } from '../src/localOffice.js';

test('offline join starts in the original lobby and accepts a walk', () => {
  const office = createLocalOffice('test-walk');
  const seen = [];
  office.subscribe((message) => seen.push(message));
  office.receive({ type: 'join', name: 'Kelffren', color: '#111111', userId: 'user-kelo' });
  const welcome = seen.find((message) => message.type === 'welcome');
  assert.equal(welcome.participants[0].name, 'Kelffren');
  assert.equal(welcome.participants[0].x, SPAWN.x);
  assert.equal(welcome.workspace.name, 'Oficina virtual');
  assert.ok(welcome.participants.length === 1);
  office.receive({ type: 'move', x: SPAWN.x + 32, y: SPAWN.y });
  const moved = seen.filter((message) => message.type === 'participants').at(-1);
  assert.equal(moved.participants[0].x, SPAWN.x + 32);
  assert.equal(moved.participants[0].facing, 'east');
  office.close();
});

test('offline sit uses an original chair and stand returns to its side', () => {
  const office = createLocalOffice('test-sit');
  const seen = [];
  office.subscribe((message) => seen.push(message));
  office.receive({ type: 'join', name: 'Invitado', color: '#7869df', userId: 'guest' });
  const seat = getOfficeSeats().slice().sort((a, b) => Math.hypot(a.standX - SPAWN.x, a.standY - SPAWN.y) - Math.hypot(b.standX - SPAWN.x, b.standY - SPAWN.y))[0];
  assert.ok(seat, 'the original map has chairs');
  office.receive({ type: 'move', x: seat.standX, y: seat.standY });
  office.receive({ type: 'seat:sit', seatId: seat.id });
  const sitting = seen.filter((message) => message.type === 'participants').at(-1).participants[0];
  assert.equal(sitting.seatId, seat.id);
  assert.equal(sitting.x, seat.x);
  office.receive({ type: 'seat:stand' });
  const standing = seen.filter((message) => message.type === 'participants').at(-1).participants[0];
  assert.equal(standing.seatId, undefined);
  assert.equal(standing.x, seat.standX);
  office.close();
});

test('offline chat stays on this device', () => {
  const office = createLocalOffice('test-chat');
  const seen = [];
  office.subscribe((message) => seen.push(message));
  office.receive({ type: 'join', name: 'Invitado', userId: 'guest' });
  office.receive({ type: 'chat', channel: 'channel', channelId: 'general', text: 'hola oficina' });
  const chat = seen.find((message) => message.type === 'chat');
  assert.equal(chat.message.text, 'hola oficina');
  assert.equal(chat.message.name, 'Invitado');
  office.close();
});
