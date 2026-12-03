import { OFFICE_SIZE, SPAWN } from '../shared/office-world.js';
import { SEAT_INTERACTION_RADIUS, canApproachSeat, getOfficeSeat } from '../shared/office-seats.js';

const CHANNELS = [
  { id: 'general', name: 'general', topic: 'Novedades de la oficina KELO' },
  { id: 'social', name: 'social', topic: 'Conversaciones informales' },
];

const storageKey = (room) => `kelo-office-offline:${room || 'kelo'}`;

function memory() {
  const bag = new Map();
  return {
    getItem: (key) => (bag.has(key) ? bag.get(key) : null),
    setItem: (key, value) => bag.set(key, String(value)),
    removeItem: (key) => bag.delete(key),
  };
}

function store() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch { /* private mode */ }
  return memory();
}

function readState(room) {
  try {
    const raw = JSON.parse(store().getItem(storageKey(room)) || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch { /* fresh office */ }
  return {};
}

function clampPoint(x, y) {
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    x: Math.max(0, Math.min(OFFICE_SIZE.width, x)),
    y: Math.max(0, Math.min(OFFICE_SIZE.height, y)),
  };
}

function cleanName(value) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40) : '';
}

/** In-browser room. Same messages the original office client already sends, without a server. */
export function createLocalOffice(room = 'kelo') {
  const listeners = new Set();
  const saved = readState(room);
  const state = {
    x: Number.isFinite(saved.x) ? saved.x : SPAWN.x,
    y: Number.isFinite(saved.y) ? saved.y : SPAWN.y,
    facing: saved.facing || 'south',
    seatId: typeof saved.seatId === 'string' ? saved.seatId : undefined,
    objects: Array.isArray(saved.objects) ? saved.objects : [],
    overrides: saved.overrides && typeof saved.overrides === 'object' ? saved.overrides : {},
    interactions: saved.interactions && typeof saved.interactions === 'object' ? saved.interactions : {},
    messages: Array.isArray(saved.messages) ? saved.messages.slice(-200) : [],
    areaNames: saved.areaNames && typeof saved.areaNames === 'object' ? saved.areaNames : {},
    channels: Array.isArray(saved.channels) && saved.channels.length ? saved.channels : CHANNELS.map((channel) => ({ ...channel })),
  };
  let self = null;
  let writeTimer = 0;
  let pendingWrite = null;

  function flush() {
    clearTimeout(writeTimer);
    writeTimer = 0;
    const write = pendingWrite;
    pendingWrite = null;
    if (write) write();
  }

  function persist() {
    const snapshot = {
      x: state.x, y: state.y, facing: state.facing, seatId: state.seatId || null,
      objects: state.objects, overrides: state.overrides, interactions: state.interactions,
      messages: state.messages.slice(-200), areaNames: state.areaNames, channels: state.channels,
    };
    const write = () => { try { store().setItem(storageKey(room), JSON.stringify(snapshot)); } catch { /* quota */ } };
    if (typeof setTimeout !== 'function') { write(); return; }
    clearTimeout(writeTimer);
    pendingWrite = write;
    writeTimer = setTimeout(flush, 120);
  }

  function emit(message) {
    for (const listener of listeners) listener(message);
  }

  function participant() {
    if (!self) return null;
    return {
      id: self.id,
      userId: self.userId,
      name: self.name,
      color: self.color,
      x: state.x,
      y: state.y,
      facing: state.facing,
      status: self.status,
      statusText: self.statusText,
      handRaised: self.handRaised || undefined,
      mic: false,
      camera: false,
      screen: false,
      avatar: self.avatar,
      seatId: state.seatId,
      role: 'admin',
    };
  }

  function emitParticipants() {
    const person = participant();
    if (!person) return;
    emit({ type: 'participants', participants: [person], meetings: {}, focusRooms: {} });
  }

  function welcome() {
    const person = participant();
    emit({
      type: 'welcome',
      id: person.id,
      userId: person.userId,
      role: 'admin',
      editPolicy: 'everyone',
      participants: [person],
      meetings: {},
      channels: state.channels,
      users: [{ userId: person.userId, name: person.name, color: person.color }],
      events: [],
      messages: state.messages,
      objects: state.objects,
      overrides: state.overrides,
      areaNames: state.areaNames,
      interactions: state.interactions,
      desks: {},
      workspace: { slug: room, name: 'Oficina virtual' },
    });
  }

  function receive(payload) {
    if (!payload || typeof payload !== 'object' || typeof payload.type !== 'string') return;
    if (payload.type === 'join') {
      const name = cleanName(payload.name) || 'Invitado';
      self = {
        id: 'local-player',
        userId: typeof payload.userId === 'string' && payload.userId ? payload.userId : 'local-player',
        name,
        color: typeof payload.color === 'string' ? payload.color : '#7869df',
        avatar: payload.avatar,
        status: 'available',
      };
      welcome();
      return;
    }
    if (!self) return;
    if (payload.type === 'move') {
      if (state.seatId) {
        emit({ type: 'error', code: 'seat_unavailable', message: 'Levántate antes de caminar.' });
        return;
      }
      const point = clampPoint(payload.x, payload.y);
      if (!point) return;
      const dx = point.x - state.x;
      const dy = point.y - state.y;
      if (dx || dy) state.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
      state.x = point.x;
      state.y = point.y;
      persist();
      emitParticipants();
      return;
    }
    if (payload.type === 'seat:sit') {
      const seat = getOfficeSeat(payload.seatId, state.objects, state.overrides);
      if (!seat) {
        emit({ type: 'error', code: 'invalid_seat', message: 'Elige una silla de la oficina.' });
        return;
      }
      if (Math.hypot(state.x - seat.x, state.y - seat.y) > SEAT_INTERACTION_RADIUS) {
        emit({ type: 'error', code: 'seat_too_far', message: 'Acércate a la silla.' });
        return;
      }
      if (!canApproachSeat({ x: state.x, y: state.y }, seat, state.objects, state.overrides)) {
        emit({ type: 'error', code: 'seat_unavailable', message: 'Acércate por el lado libre de la silla.' });
        return;
      }
      state.x = seat.x;
      state.y = seat.y;
      state.facing = seat.facing || state.facing;
      state.seatId = seat.id;
      persist();
      emitParticipants();
      return;
    }
    if (payload.type === 'seat:stand') {
      const seat = state.seatId ? getOfficeSeat(state.seatId, state.objects, state.overrides) : null;
      state.seatId = undefined;
      if (seat) { state.x = seat.standX; state.y = seat.standY; }
      persist();
      emitParticipants();
      return;
    }
    if (payload.type === 'profile') {
      const name = cleanName(payload.name);
      if (name) self.name = name;
      if (typeof payload.color === 'string') self.color = payload.color;
      if (payload.avatar) self.avatar = payload.avatar;
      if (typeof payload.status === 'string') self.status = payload.status;
      if (typeof payload.statusText === 'string') self.statusText = payload.statusText.slice(0, 60);
      if (typeof payload.handRaised === 'boolean') self.handRaised = payload.handRaised;
      emitParticipants();
      emit({ type: 'users', users: [{ userId: self.userId, name: self.name, color: self.color }] });
      return;
    }
    if (payload.type === 'chat' && typeof payload.text === 'string' && payload.text.trim()) {
      const message = {
        id: `m-${Date.now()}`,
        participantId: self.id,
        userId: self.userId,
        name: self.name,
        text: payload.text.trim().slice(0, 4000),
        channel: payload.channel === 'dm' ? 'dm' : payload.channel === 'nearby' ? 'nearby' : payload.channel === 'meeting' ? 'meeting' : 'channel',
        channelId: payload.channelId || 'general',
        createdAt: new Date().toISOString(),
      };
      state.messages = [...state.messages, message].slice(-200);
      persist();
      emit({ type: 'chat', message });
      return;
    }
    if (payload.type === 'react' && typeof payload.emoji === 'string') {
      emit({ type: 'reaction', participantId: self.id, emoji: payload.emoji.slice(0, 8), at: Date.now() });
      return;
    }
    if (payload.type === 'area:rename' && typeof payload.areaId === 'string' && typeof payload.name === 'string') {
      state.areaNames = { ...state.areaNames, [payload.areaId]: payload.name.slice(0, 40) };
      persist();
      emit({ type: 'areas', areaNames: state.areaNames });
      return;
    }
    if (payload.type === 'object:add' && typeof payload.kind === 'string') {
      const point = clampPoint(payload.x, payload.y);
      if (!point) return;
      state.objects = [...state.objects, { id: `local-${Date.now()}`, kind: payload.kind, color: payload.color, facing: payload.facing, ...point, ...(payload.free ? { free: true } : {}) }];
      persist();
      emit({ type: 'objects', objects: state.objects, overrides: state.overrides, interactions: state.interactions });
      return;
    }
    if (payload.type === 'object:update' && typeof payload.id === 'string') {
      const index = state.objects.findIndex((object) => object.id === payload.id);
      if (index >= 0) {
        const next = { ...state.objects[index] };
        const point = clampPoint(payload.x ?? next.x, payload.y ?? next.y);
        if (point && (payload.x !== undefined || payload.y !== undefined)) Object.assign(next, point);
        if (typeof payload.facing === 'string') next.facing = payload.facing;
        state.objects = state.objects.map((object, i) => (i === index ? next : object));
      }
      persist();
      emit({ type: 'objects', objects: state.objects, overrides: state.overrides, interactions: state.interactions });
      return;
    }
    if (payload.type === 'object:remove' && typeof payload.id === 'string') {
      state.objects = state.objects.filter((object) => object.id !== payload.id);
      persist();
      emit({ type: 'objects', objects: state.objects, overrides: state.overrides, interactions: state.interactions });
      return;
    }
    if (payload.type === 'object:interaction' && typeof payload.id === 'string') {
      const interactions = { ...state.interactions };
      if (payload.interaction) interactions[payload.id] = payload.interaction;
      else delete interactions[payload.id];
      state.interactions = interactions;
      persist();
      emit({ type: 'objects', objects: state.objects, overrides: state.overrides, interactions: state.interactions });
    }
  }

  return {
    receive,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    close() { listeners.clear(); flush(); },
    debug: () => ({ ...state, self }),
  };
}
