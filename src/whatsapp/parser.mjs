const STATUS_RANK = { sent: 1, delivered: 2, read: 3, failed: 4 };

export function toSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.floor(value > 1e12 ? value / 1000 : value);
  if (typeof value === 'string' && /^\d{10,16}$/.test(value)) return toSeconds(Number(value));
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? Math.floor(parsed / 1000) : 0;
}

export function nextStatus(current, incoming) {
  if (!STATUS_RANK[incoming]) return current || null;
  if (!current) return incoming;
  if (current === 'failed' || incoming === 'failed') return 'failed';
  return STATUS_RANK[incoming] >= STATUS_RANK[current] ? incoming : current;
}

function preview(message) {
  const type = message?.type || 'unknown';
  const part = message?.[type] || {};
  if (type === 'text') return String(message.text?.body || '').slice(0, 4000);
  if (type === 'reaction') return message.reaction?.emoji ? `[Reacción] ${message.reaction.emoji}` : '[Reacción]';
  const names = {
    image: 'Imagen', audio: 'Audio', video: 'Video', document: 'Documento', sticker: 'Sticker',
    location: 'Ubicación', contacts: 'Contacto', interactive: 'Interactivo', button: 'Botón', system: 'Sistema'
  };
  const extra = part.caption || part.filename || part.text || part.button_reply?.title || part.list_reply?.title || part.body?.text || (typeof part.body === 'string' ? part.body : '');
  return (`[${names[type] || type}] ${extra}`).trim().slice(0, 4000);
}

export function referralOf(message) {
  const ref = message?.referral;
  if (!ref || typeof ref !== 'object') return null;
  const picked = {};
  for (const key of ['source_type', 'source_id', 'source_url', 'headline', 'body', 'media_type', 'image_url', 'video_url', 'thumbnail_url', 'ctwa_clid']) {
    if (typeof ref[key] === 'string' && ref[key]) picked[key] = ref[key].slice(0, 500);
  }
  return Object.keys(picked).length ? { confidence: 'confirmed', ...picked } : null;
}

function rowFrom(message, { account, direction, source, peer }) {
  if (!message?.id || typeof message.id !== 'string' || message.id.length > 200) return { skip: 'missing_id' };
  if (!peer || !/^\d{6,20}$/.test(String(peer))) return { skip: 'invalid_peer' };
  return {
    account,
    id: message.id,
    peer: String(peer),
    body: preview(message),
    direction,
    source,
    messageType: message.type || 'unknown',
    ts: toSeconds(message.timestamp),
    mediaId: message[message.type]?.id || null,
    referral: referralOf(message)
  };
}

export function parseWebhook(payload) {
  const out = { messages: [], echoes: [], statuses: [], contacts: [], history: [], accountUpdates: [], unknown: [] };
  for (const entry of payload?.entry || []) {
    for (const change of entry?.changes || []) {
      const field = change?.field || 'unknown';
      const value = change?.value || {};
      const account = value.metadata?.phone_number_id || null;
      if (field === 'messages') {
        for (const message of value.messages || []) out.messages.push(rowFrom(message, { account, direction: 'in', source: 'unknown', peer: message.from }));
        for (const status of value.statuses || []) out.statuses.push({ account, id: status.id, status: status.status, ts: toSeconds(status.timestamp), recipient: status.recipient_id || null });
      } else if (field === 'smb_message_echoes') {
        for (const message of [...(Array.isArray(value.message_echoes) ? value.message_echoes : []), ...(Array.isArray(value.smb_message_echoes) ? value.smb_message_echoes : [])]) out.echoes.push(rowFrom(message, { account, direction: 'out', source: 'mobile_app', peer: message.to }));
      } else if (field === 'history') {
        const chunks = value.history || value.messages || [];
        const threads = Array.isArray(chunks) ? chunks : [chunks];
        for (const thread of threads) {
          const list = thread?.messages || thread?.thread?.messages || [];
          for (const message of list) {
            const fromBusiness = message.from && message.from === value.metadata?.display_phone_number;
            out.history.push(rowFrom(message, {
              account,
              direction: fromBusiness ? 'out' : 'in',
              source: 'history_import',
              peer: fromBusiness ? message.to : message.from
            }));
          }
        }
        if (value.errors) out.history.push({ skip: 'history_declined', errors: value.errors.map(error => error.code).filter(Boolean) });
      } else if (field === 'smb_app_state_sync') {
        for (const contact of value.state_sync || value.contacts || []) {
          const item = contact.contact || contact;
          out.contacts.push({
            account,
            action: contact.action || 'add',
            phone: item.phone_number || null,
            name: item.full_name || item.first_name || null,
            userId: item.user_id || null
          });
        }
      } else if (field === 'account_update') {
        out.accountUpdates.push({ account, event: value.event || null, ban: value.ban_info?.waba_ban_state || null });
      } else out.unknown.push(field);
    }
  }
  return out;
}
