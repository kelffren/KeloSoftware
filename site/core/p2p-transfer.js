// KELO Transfer v1: bounded, ordered, acknowledged blocks over the shared peer.
export const BLOCK = 16 * 1024;
export const MAX_BLOCK = 48 * 1024;
export const MAX_FILE = 2 * 1024 ** 3;
const ZERO = '0'.repeat(64);
const hex = bytes => Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
export const digest = async data => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
const chainHash = (previous, hash) => digest(new TextEncoder().encode(previous + hash));
const validId = id => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
const terminal = state => ['complete', 'cancelled', 'rejected'].includes(state);

export class Transfer {
  constructor(channel, {onChange = () => {}, onOffer = () => {}, limit = MAX_FILE, ackTimeout = 30000, maxMessageSize = () => BLOCK + 512} = {}) {
    this.channel = channel; this.onChange = onChange; this.onOffer = onOffer;
    this.limit = Math.min(limit, MAX_FILE); this.ackTimeout = ackTimeout; this.items = new Map(); this.waiters = new Map();
    this.maxMessageSize = maxMessageSize;
    this.queue = Promise.resolve(); this.queued = 0; this.closed = false;
    channel.binaryType = 'arraybuffer'; channel.bufferedAmountLowThreshold = BLOCK * 2;
    channel.addEventListener('message', e => {
      if (++this.queued > 8) { this.close('receive-overflow'); return; }
      this.queue = this.queue.then(() => this.message(e.data)).catch(error => this.close(error.message)).finally(() => this.queued--);
    });
    channel.addEventListener('close', () => this.close('channel-closed'));
  }
  emit(item) {
    const seconds = Math.max(.001, (performance.now() - item.started) / 1000);
    const speed = Math.max(0, item.offset - item.startOffset) / seconds;
    this.onChange({...item, file: undefined, sink: undefined, speedMBps: speed / 1e6,
      etaSeconds: speed > 0 ? (item.size - item.offset) / speed : null});
  }
  control(message) {
    if (this.closed || this.channel.readyState !== 'open') throw Error('channel-not-open');
    this.channel.send(JSON.stringify(message));
  }
  async sendFile(file) {
    if (!Number.isSafeInteger(file.size) || file.size < 0 || file.size > this.limit) throw Error('file-limit');
    if (this.items.size >= 32) throw Error('transfer-list-full');
    const negotiated = this.maxMessageSize();
    const blockSize = Math.min(MAX_BLOCK, (negotiated === Infinity ? MAX_BLOCK + 512 : negotiated) - 512);
    if (!Number.isSafeInteger(blockSize) || blockSize < 1024) throw Error('message-size-too-small');
    const item = {id: crypto.randomUUID(), name: file.name.slice(0, 240), size: file.size,
      file, blockSize, direction: 'send', offset: 0, chain: ZERO, state: 'offered', started: performance.now(), startOffset: 0};
    this.items.set(item.id, item); this.emit(item);
    this.control({t: 'offer', id: item.id, name: item.name, size: item.size, blockSize});
    return item.id;
  }
  async accept(id, sink) {
    const item = this.items.get(id);
    if (!item || item.direction !== 'receive' || item.state !== 'offered') throw Error('offer-unavailable');
    item.sink = sink; item.state = 'receiving'; this.emit(item);
    this.control({t: 'ready', id, offset: item.offset, chain: item.chain});
  }
  reject(id) { const item = this.items.get(id); if (!item) return; item.state = 'rejected'; this.control({t: 'cancel', id}); this.emit(item); }
  pause(id) {
    const item = this.items.get(id); if (!item || terminal(item.state)) return;
    item.state = 'paused'; this.control({t: 'pause', id}); this.emit(item);
  }
  resume(id) {
    const item = this.items.get(id); if (!item || terminal(item.state) || item.state === 'offered') return;
    item.state = item.direction === 'send' ? 'waiting' : 'receiving';
    this.control({t: 'resume', id}); this.emit(item);
  }
  async cancel(id) {
    const item = this.items.get(id); if (!item || terminal(item.state)) return;
    item.state = 'cancelled'; this.waiters.get(id)?.reject(Error('cancelled')); this.waiters.delete(id);
    try { this.control({t: 'cancel', id}); } finally { await item.sink?.abort(); this.emit(item); }
  }
  async message(data) {
    if (this.closed) return;
    if (typeof data !== 'string') return this.block(data);
    if (data.length > 1024) throw Error('control-limit');
    const m = JSON.parse(data);
    if (!m || !validId(m.id)) throw Error('invalid-message');
    let item = this.items.get(m.id);
    if (m.t === 'offer') {
      if (item) return;
      if (this.items.size >= 32 || typeof m.name !== 'string' || m.name.length > 240 ||
          !Number.isSafeInteger(m.size) || m.size < 0 || m.size > this.limit ||
          !Number.isSafeInteger(m.blockSize ?? BLOCK) || (m.blockSize ?? BLOCK) < 1024 || (m.blockSize ?? BLOCK) > MAX_BLOCK) {
        this.control({t: 'cancel', id: m.id}); return;
      }
      item = {id: m.id, name: m.name, size: m.size, blockSize: m.blockSize ?? BLOCK, direction: 'receive', offset: 0, chain: ZERO,
        state: 'offered', started: performance.now(), startOffset: 0};
      this.items.set(m.id, item); this.emit(item); this.onOffer({...item}); return;
    }
    if (!item) throw Error('unknown-transfer');
    if (m.t === 'cancel') {
      item.state = 'cancelled'; this.waiters.get(m.id)?.reject(Error('cancelled'));
      await item.sink?.abort(); this.emit(item); return;
    }
    if (item.state === 'complete' && item.direction === 'receive') {
      if (m.t === 'resume') this.control({t: 'ready', id: item.id, offset: item.offset, chain: item.chain});
      if (m.t === 'finish' && m.chain === item.chain) this.control({t: 'done', id: item.id, offset: item.offset, chain: item.chain});
      return;
    }
    if (terminal(item.state)) return;
    if (m.t === 'pause') { item.state = 'paused'; this.emit(item); return; }
    if (m.t === 'resume') {
      if (item.state === 'offered') return;
      if (item.direction === 'receive') {
        item.state = 'receiving'; this.control({t: 'ready', id: item.id, offset: item.offset, chain: item.chain});
      } else { item.state = 'waiting'; this.control({t: 'resume', id: item.id}); }
      return;
    }
    if (m.t === 'ready' && item.direction === 'send' && item.state !== 'sending') {
      // Receiver may have committed the single in-flight block before an interruption.
      if (m.offset === item.pending?.offset && m.chain === item.pending.chain) {
        item.offset = m.offset; item.chain = m.chain;
      } else if (m.offset !== item.offset || m.chain !== item.chain) throw Error('resume-integrity');
      item.state = 'sending'; item.started = performance.now(); item.startOffset = item.offset;
      item.restart = true;
      this.pump(item); return;
    }
    if (m.t === 'ack' || m.t === 'done') { this.waiters.get(item.id)?.resolve(m); return; }
    if (m.t === 'finish' && item.direction === 'receive' && item.sink) {
      if (item.offset !== item.size || m.chain !== item.chain) throw Error('file-integrity');
      await item.sink.close(); item.state = 'complete'; this.emit(item);
      this.control({t: 'done', id: item.id, offset: item.offset, chain: item.chain});
    }
  }
  async block(data) {
    if (!(data instanceof ArrayBuffer) || data.byteLength < 5 || data.byteLength > MAX_BLOCK + 512) throw Error('block-limit');
    const length = new DataView(data).getUint32(0);
    if (length > 500 || length + 4 > data.byteLength) throw Error('block-header');
    const m = JSON.parse(new TextDecoder().decode(data.slice(4, 4 + length)));
    const item = this.items.get(m.id), bytes = data.slice(4 + length);
    if (item?.state === 'cancelled' || item?.state === 'rejected') return;
    if (!item || item.direction !== 'receive' || !item.sink || !['receiving', 'paused'].includes(item.state)) throw Error('receive-not-authorized');
    if (m.offset !== item.offset || bytes.byteLength !== Math.min(item.blockSize, item.size - item.offset) || !bytes.byteLength) throw Error('block-offset');
    const hash = await digest(bytes);
    if (hash !== m.hash) throw Error('block-integrity');
    const next = await chainHash(item.chain, hash);
    await item.sink.write(bytes); // ACK only after storage succeeds. Never ACK queued RAM.
    item.offset += bytes.byteLength; item.chain = next; this.emit(item);
    this.control({t: 'ack', id: item.id, offset: item.offset, chain: next});
  }
  wait(id) {
    let timer;
    const promise = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('ack-timeout')), this.ackTimeout);
      this.waiters.set(id, {resolve, reject});
    });
    return promise.finally(() => { clearTimeout(timer); this.waiters.delete(id); });
  }
  async drain() {
    if (this.channel.bufferedAmount <= BLOCK * 4) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(Error('buffer-timeout')), 10000);
      const low = () => finish(), close = () => finish(Error('channel-closed'));
      const finish = error => { clearTimeout(timer); this.channel.removeEventListener('bufferedamountlow', low); this.channel.removeEventListener('close', close); error ? reject(error) : resolve(); };
      this.channel.addEventListener('bufferedamountlow', low); this.channel.addEventListener('close', close);
    });
  }
  async pump(item) {
    if (item.running) return;
    item.running = true; item.restart = false;
    try {
      while (item.state === 'sending' && !this.closed && item.offset < item.size) {
        const bytes = await item.file.slice(item.offset, item.offset + item.blockSize).arrayBuffer();
        const hash = await digest(bytes), next = await chainHash(item.chain, hash);
        const header = new TextEncoder().encode(JSON.stringify({id: item.id, offset: item.offset, hash}));
        const frame = new Uint8Array(4 + header.length + bytes.byteLength);
        new DataView(frame.buffer).setUint32(0, header.length); frame.set(header, 4); frame.set(new Uint8Array(bytes), 4 + header.length);
        await this.drain();
        if (item.state !== 'sending' || this.closed) break;
        item.pending = {offset: item.offset + bytes.byteLength, chain: next};
        const ack = this.wait(item.id);
        try { this.channel.send(frame.buffer); } catch (e) { this.waiters.get(item.id)?.reject(e); }
        const result = await ack;
        if (result.t !== 'ack' || result.offset !== item.pending.offset || result.chain !== next) throw Error('ack-integrity');
        item.offset = result.offset; item.chain = next; item.pending = null; this.emit(item);
      }
      if (item.state === 'sending' && item.offset === item.size && !this.closed) {
        const done = this.wait(item.id); this.control({t: 'finish', id: item.id, chain: item.chain});
        const result = await done;
        if (result.t !== 'done' || result.chain !== item.chain || result.offset !== item.size) throw Error('completion-integrity');
        item.state = 'complete'; item.file = null; this.emit(item);
      }
    } catch (error) {
      if (!terminal(item.state)) { item.state = 'interrupted'; item.error = error.message; this.emit(item); }
    } finally { item.running = false; if (item.restart && item.state === 'sending') this.pump(item); }
  }
  close(reason = 'disconnected') {
    if (this.closed) return; this.closed = true;
    for (const waiter of this.waiters.values()) waiter.reject(Error(reason));
    for (const item of this.items.values()) if (!terminal(item.state)) {
      item.state = 'cancelled'; item.error = reason; item.sink?.abort().catch(() => {}); this.emit(item);
    }
  }
}

export async function createReceiveSink(item) {
  if (!navigator.storage?.getDirectory) throw Error('local-streaming-storage-unavailable');
  const estimate = await navigator.storage.estimate();
  if (Number.isFinite(estimate.quota) && estimate.quota - (estimate.usage || 0) < item.size * 1.1) throw Error('insufficient-local-storage');
  const root = await navigator.storage.getDirectory();
  const handle = await root.getFileHandle('kelo-' + item.id, {create: true});
  const writer = await handle.createWritable();
  let closed = false;
  return {
    write: bytes => writer.write(bytes),
    async close() { await writer.close(); closed = true; },
    async file() { if (!closed) throw Error('file-incomplete'); return handle.getFile(); },
    async abort() { if (!closed) await writer.abort().catch(() => {}); await root.removeEntry('kelo-' + item.id).catch(() => {}); },
    async remove() { await root.removeEntry('kelo-' + item.id); }
  };
}
