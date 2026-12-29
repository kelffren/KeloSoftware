import { celebrateAcademy } from './kelo-celebrate.mjs';
// «Inglés para Ganar Más» — Funciones con servidor London + WhatsApp sin API.
// 1. Certificado «Inglés Laboral KELO» verificable con QR (al aprobar los 4 simuladores).
// 2. Progreso guardado entre dispositivos con código/enlace sin contraseña (merge seguro).
// 3. Comunidad semanal por barrio y oficio + reto semanal (opcional, anónimo por defecto, sin datos falsos).
// 4. Tutor de voz con IA local en London (Web Speech + Ollama), con degradación elegante.
// 5. Práctica diaria y compartir logros por WhatsApp (wa.me, funciona incluso offline).

import { el as rawEl, button as btn } from './ui.mjs';
function el(tag, content, cls) {
  if (Array.isArray(content)) {
    const node = rawEl(tag, undefined, cls);
    for (const c of content) if (c != null) node.append(c);
    return node;
  }
  return rawEl(tag, content, cls);
}
import { readOficio, oficioById } from './ganar-mas-oficios.mjs';
import { readMeta, readSimScores, goalById } from './ganar-mas-significado.mjs?v=significado-1';

export const LONDON_API_BASE = 'https://academy-api.85-155-181-64.sslip.io';
export const SYNC_CODE_KEY = 'kelo-ganar-mas-sync-code-v1';
export const CERT_KEY = 'kelo-ganar-mas-cert-v1';
export const COMMUNITY_KEY = 'kelo-ganar-mas-community-v1';

const SYNC_STORAGE_PREFIX = 'kelo-ganar-mas-';
const BOROUGHS = Object.freeze([
  ['bronx', 'Bronx'],
  ['queens', 'Queens'],
  ['brooklyn', 'Brooklyn'],
  ['manhattan', 'Manhattan'],
  ['staten_island', 'Staten Island'],
  ['new_jersey', 'New Jersey'],
  ['otra_ciudad', 'Otra ciudad EE. UU.'],
]);

const SCENARIOS = Object.freeze([
  { id: 'entrevista', label: 'Entrevista', intro: 'Hi! Thanks for coming in today. Tell me a little about your work experience.' },
  { id: 'jefe', label: 'Con el jefe', intro: 'Hey, got a minute? Let us talk about your schedule and hours for this week.' },
  { id: 'cliente', label: 'Con un cliente', intro: 'Excuse me, could you help me with something real quick?' },
]);

async function apiJson(path, opts = {}) {
  const ctrl = new AbortController();
  const timeoutMs = opts.timeoutMs || 12000;
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(LONDON_API_BASE + path, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.' }));
    if (!res.ok) return { ok: false, status: res.status, error: data.error || 'Error del servidor (' + res.status + ').', data };
    return data;
  } catch {
    return { ok: false, offline: true, error: 'El servidor no responde ahora mismo. Tu progreso local sigue a salvo.' };
  } finally {
    clearTimeout(timer);
  }
}

export function collectLocalSnapshot(storage) {
  const out = {};
  if (!storage) return out;
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k) continue;
      if (k.startsWith(SYNC_STORAGE_PREFIX) || k === 'kelo-academy-guest-v1') {
        const v = storage.getItem(k);
        if (typeof v === 'string') out[k] = v;
      }
    }
  } catch {}
  return out;
}

export function applyMergedSnapshot(storage, payload) {
  if (!storage || !payload || typeof payload !== 'object') return;
  for (const [k, v] of Object.entries(payload)) {
    if (typeof v !== 'string') continue;
    if (k.startsWith(SYNC_STORAGE_PREFIX) || k === 'kelo-academy-guest-v1') {
      try { storage.setItem(k, v); } catch {}
    }
  }
}

export async function maybeAutoSyncFromUrl(storage) {
  if (typeof window === 'undefined' || !storage) return null;
  try {
    const url = new URL(window.location.href);
    const paramCode = (url.searchParams.get('sync') || '').trim().toUpperCase();
    if (!/^KELO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(paramCode)) return null;
    const res = await apiJson('/api/sync/push', {
      method: 'POST',
      body: { code: paramCode, payload: collectLocalSnapshot(storage) },
    });
    if (res.ok && res.payload) {
      applyMergedSnapshot(storage, res.payload);
      storage.setItem(SYNC_CODE_KEY, paramCode);
      url.searchParams.delete('sync');
      window.history.replaceState({}, '', url.toString());
      return { ok: true, code: paramCode };
    }
  } catch {}
  return null;
}

function readCommunityPrefs(storage) {
  try {
    const raw = storage?.getItem?.(COMMUNITY_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : null;
  } catch { return null; }
}

function writeCommunityPrefs(storage, obj) {
  try { storage?.setItem?.(COMMUNITY_KEY, JSON.stringify(obj)); } catch {}
}

function getOrCreateMemberId(storage) {
  const prev = readCommunityPrefs(storage);
  if (prev?.memberId) return prev.memberId;
  const id = 'm-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  writeCommunityPrefs(storage, { ...(prev || {}), memberId: id });
  return id;
}

function readSavedCert(storage) {
  try {
    const raw = storage?.getItem?.(CERT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function computeWeeklyStats(storage) {
  const scores = readSimScores(storage);
  let simsPassed = 0;
  for (const wk of ['1', '2', '3', '4']) {
    if (Number(scores[wk]?.best || 0) >= 60) simsPassed++;
  }
  let daysDone = 0;
  let xp = 0;
  try {
    const plan = JSON.parse(storage?.getItem?.('kelo-ganar-mas-v2') || '{}');
    daysDone = Object.values(plan.days || {}).filter(d => d && d.done).length;
    xp = Number(plan.xp || 0);
  } catch {}
  let phrasesSpoken = 0;
  try {
    const hab = JSON.parse(storage?.getItem?.('kelo-ganar-mas-habito-v1') || '{}');
    phrasesSpoken = Number(hab.phrasesSpoken || hab.totalSpoken || 0);
  } catch {}
  let daysThisWeek = 0;
  try {
    const act = JSON.parse(storage?.getItem?.('kelo-ganar-mas-activity-v1') || '{}');
    const cutoff = Date.now() - 7 * 86400000;
    for (const [k, v] of Object.entries(act)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v) {
        const ts = Date.parse(k + 'T12:00:00Z');
        if (!Number.isNaN(ts) && ts >= cutoff) daysThisWeek++;
      }
    }
  } catch {}
  daysThisWeek = Math.min(7, Math.max(daysThisWeek, daysDone > 0 ? 1 : 0));
  const weeklyPoints = daysThisWeek * 30 + simsPassed * 50 + Math.min(100, phrasesSpoken * 2);
  return { simsPassed, daysDone, xp, phrasesSpoken, daysThisWeek, weeklyPoints, scores };
}

export function renderLondonHub({ storage, dayObj, onSpeak, onProgressChanged }) {
  const wrap = el('section', undefined, 'gml-hub');
  wrap.setAttribute('aria-label', 'Herramientas en vivo de KELO Academy');

  const statusEl = el('span', 'Conectando…', 'gml-status');
  const head = el('div', [
    el('p', 'TU ACADEMIA EN VIVO', 'gml-kicker'),
    statusEl,
  ], 'gml-head');
  wrap.append(head);

  const bannerSlot = el('div');
  wrap.append(bannerSlot);

  let activeTab = 'tutor';
  let serverOnline = false;
  let tutorReady = false;

  const tabs = [
    ['tutor', '🎙️ Tutor IA'],
    ['cert', '🎓 Certificado'],
    ['community', '🏆 Comunidad'],
    ['sync', '☁️ Sincronizar'],
    ['whatsapp', '💬 WhatsApp'],
  ];

  const tabBar = el('div', undefined, 'gml-tabs');
  tabBar.setAttribute('role', 'tablist');
  const tabBtns = new Map();
  const panel = el('div', undefined, 'gml-panel');

  const renderPanel = () => {
    for (const [id, b] of tabBtns.entries()) {
      b.classList.toggle('on', id === activeTab);
      b.setAttribute('aria-selected', id === activeTab ? 'true' : 'false');
    }
    panel.replaceChildren();
    if (activeTab === 'tutor') renderTutorPanel(panel);
    else if (activeTab === 'cert') renderCertPanel(panel);
    else if (activeTab === 'community') renderCommunityPanel(panel);
    else if (activeTab === 'sync') renderSyncPanel(panel);
    else renderWhatsAppPanel(panel);
  };

  for (const [id, label] of tabs) {
    const b = btn(label, () => { activeTab = id; renderPanel(); }, 'gml-tab');
    b.setAttribute('role', 'tab');
    tabBtns.set(id, b);
    tabBar.append(b);
  }
  wrap.append(tabBar, panel);

  // 1. TUTOR IA (Role-play por oficio con voz Web Speech + Ollama local en London)
  let scenarioId = 'entrevista';
  let chatHistory = [];
  let tutorBusy = false;

  function renderTutorPanel(root) {
    const oficio = oficioById(readOficio(storage) || 'otro');
    root.append(
      el('h3', 'Tutor de voz para ' + (oficio?.label || 'tu trabajo'), 'gml-title'),
      el('p', 'Practica una conversación real en inglés. Habla con el micrófono o escribe y recibe una corrección amable en español.', 'gml-sub')
    );

    const chips = el('div', undefined, 'gml-chips');
    for (const sc of SCENARIOS) {
      const c = btn(sc.label, () => {
        scenarioId = sc.id;
        chatHistory = [];
        renderPanel();
      }, 'gml-chip' + (sc.id === scenarioId ? ' on' : ''));
      chips.append(c);
    }
    root.append(chips);

    const scObj = SCENARIOS.find(s => s.id === scenarioId) || SCENARIOS[0];
    const chatBox = el('div', undefined, 'gml-chat');
    const introRow = el('div', [
      el('p', 'Tutor: "' + scObj.intro + '"', 'gml-msg-en'),
      btn('🔊 Escuchar', () => onSpeak?.(scObj.intro, 0.95), 'gml-link'),
    ]);
    chatBox.append(introRow);

    for (const item of chatHistory) {
      if (item.role === 'user') {
        chatBox.append(el('p', 'Tú: ' + item.text, 'gml-msg-you'));
      } else {
        const block = el('div', [
          el('p', 'Tutor: "' + item.replyEn + '"', 'gml-msg-en'),
          el('p', '💡 ' + item.tipEs, 'gml-msg-tip'),
          el('p', 'Prueba decir: "' + item.suggestedEn + '"', 'gml-msg-sug'),
          btn('🔊 Escuchar respuesta', () => onSpeak?.(item.replyEn, 0.95), 'gml-link'),
        ]);
        chatBox.append(block);
      }
    }
    root.append(chatBox);

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'gml-input';
    input.placeholder = 'Escribe tu respuesta en inglés o usa el micrófono…';
    input.setAttribute('aria-label', 'Tu respuesta en inglés');

    const fb = el('p', '', 'gml-feedback');

    const sendTurn = async (text) => {
      const clean = (text || '').trim();
      if (!clean || tutorBusy) return;
      tutorBusy = true;
      fb.className = 'gml-feedback';
      fb.textContent = 'Pensando tu respuesta y consejo… (unos segundos)';
      sendBtn.disabled = true;
      if (micBtn) micBtn.disabled = true;

      const histForApi = chatHistory.map(h => ({ role: h.role, text: h.role === 'user' ? h.text : h.replyEn }));
      const res = await apiJson('/api/tutor/chat', {
        method: 'POST',
        timeoutMs: 28000,
        body: {
          oficioId: oficio?.id || 'otro',
          scenarioId,
          userText: clean,
          history: histForApi,
        },
      });
      tutorBusy = false;
      if (res.ok) {
        chatHistory.push({ role: 'user', text: clean });
        chatHistory.push({
          role: 'assistant',
          replyEn: res.replyEn,
          tipEs: res.tipEs,
          suggestedEn: res.suggestedEn,
        });
        renderPanel();
        try { onSpeak?.(res.replyEn, 0.95); } catch {}
      } else {
        sendBtn.disabled = false;
        if (micBtn) micBtn.disabled = false;
        fb.textContent = res.error || 'No se pudo conectar con el tutor ahora.';
      }
    };

    const sendBtn = btn('Enviar', () => sendTurn(input.value), 'gml-btn');
    input.addEventListener('keydown', e => { if (e.key === 'Enter') sendTurn(input.value); });

    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    let micBtn = null;
    if (SR) {
      micBtn = btn('🎙️ Hablar', () => {
        try {
          const rec = new SR();
          rec.lang = 'en-US';
          rec.interimResults = false;
          fb.className = 'gml-feedback is-ok';
          fb.textContent = 'Escuchando en inglés… habla ahora.';
          rec.onresult = ev => {
            const spoken = ev.results?.[0]?.[0]?.transcript || '';
            input.value = spoken;
            if (spoken) sendTurn(spoken);
          };
          rec.onerror = () => { fb.className = 'gml-feedback'; fb.textContent = 'No se captó voz; puedes escribir tu respuesta abajo.'; };
          rec.start();
        } catch {
          fb.textContent = 'Tu navegador no dejó abrir el micrófono. Escribe tu respuesta abajo.';
        }
      }, 'gml-btn alt');
    }

    const row = el('div', micBtn ? [input, micBtn, sendBtn] : [input, sendBtn], 'gml-row');
    root.append(row, fb);
    if (!serverOnline && statusEl.textContent !== 'Conectando…') {
      root.append(el('p', 'El tutor IA requiere conexión al servidor. Si estás sin señal, usa el simulador semanal arriba: funciona 100% sin internet.', 'gml-note'));
    } else if (serverOnline && !tutorReady) {
      root.append(el('p', 'El modelo de IA está iniciando o en pausa. Intenta en unos segundos o usa el simulador semanal.', 'gml-note'));
    }
  }

  // 2. CERTIFICADO VERIFICABLE CON QR
  function renderCertPanel(root) {
    const stats = computeWeeklyStats(storage);
    const meta = readMeta(storage);
    const oficio = oficioById(meta?.oficioId || readOficio(storage) || 'otro');
    const goal = goalById(meta?.goalId);
    const savedCert = readSavedCert(storage);

    root.append(
      el('h3', 'Certificado «Inglés Laboral KELO»', 'gml-title'),
      el('p', 'Aprueba los 4 simuladores semanales (mínimo 60/100 cada uno) para emitir tu certificado verificable con código QR para tu resume o tu jefe.', 'gml-sub')
    );

    const list = el('ul', undefined, 'gml-list');
    const labels = [
      ['1', 'Semana 1 · Entrevista corta'],
      ['2', 'Semana 2 · Hablar con el jefe'],
      ['3', 'Semana 3 · Llamadas y vida diaria'],
      ['4', 'Semana 4 · Entrevista y aumento'],
    ];
    let allPassed = true;
    for (const [wk, label] of labels) {
      const sc = Number(stats.scores[wk]?.best || 0);
      const ok = sc >= 60;
      if (!ok) allPassed = false;
      list.append(el('li', [
        el('span', label),
        el('span', ok ? '✓ ' + sc + '/100' : (sc > 0 ? sc + '/100 (meta 60)' : 'Pendiente'), ok ? 'gml-ok' : 'gml-pending'),
      ]));
    }
    root.append(list);

    const fb = el('p', '', 'gml-feedback');

    if (allPassed) {
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'gml-input';
      nameInput.placeholder = 'Tu nombre completo para el certificado';
      nameInput.value = savedCert?.studentName || '';
      const issueBtn = btn(savedCert ? 'Emitir certificado actualizado' : 'Emitir mi certificado con QR', async () => {
        const studentName = nameInput.value.trim();
        if (studentName.length < 2) {
          fb.className = 'gml-feedback';
          fb.textContent = 'Escribe tu nombre completo primero.';
          return;
        }
        issueBtn.disabled = true;
        fb.className = 'gml-feedback';
        fb.textContent = 'Generando tu certificado verificable…';
        const res = await apiJson('/api/certificates', {
          method: 'POST',
          body: {
            studentName,
            oficioId: oficio?.id || 'otro',
            oficioLabel: oficio?.label || 'Trabajo general',
            goalLabel: goal?.headline || 'Inglés laboral práctico',
            simScores: stats.scores,
            daysDone: stats.daysDone,
            phrasesSpoken: stats.phrasesSpoken,
          },
        });
        issueBtn.disabled = false;
        if (res.ok) {
          try { storage?.setItem?.(CERT_KEY, JSON.stringify(res)); } catch {}
          try { celebrateAcademy('certificado', { name: studentName }); } catch {}
          renderPanel();
        } else {
          fb.textContent = res.error || 'No se pudo emitir ahora mismo.';
        }
      }, 'gml-btn');
      root.append(el('div', [nameInput, issueBtn], 'gml-row'), fb);
    } else {
      root.append(el('p', 'Te faltan ' + (4 - stats.simsPassed) + ' simulador(es) por aprobar para desbloquear tu certificado con QR.', 'gml-note'));
    }

    if (savedCert?.id && savedCert?.verifyUrl) {
      const qrImg = el('img', undefined, 'gml-cert-qr');
      qrImg.src = savedCert.qrPngUrl;
      qrImg.alt = 'Código QR del certificado ' + savedCert.id;
      qrImg.width = 116;
      qrImg.height = 116;

      const openLink = el('a', 'Abrir / Guardar PDF', 'gml-btn');
      openLink.href = savedCert.verifyUrl;
      openLink.target = '_blank';
      openLink.rel = 'noopener noreferrer';

      const dlQr = el('a', 'Descargar QR (PNG)', 'gml-btn alt');
      dlQr.href = savedCert.qrPngUrl;
      dlQr.download = savedCert.id + '-qr.png';
      dlQr.target = '_blank';
      dlQr.rel = 'noopener noreferrer';

      const info = el('div', [
        el('div', savedCert.id, 'gml-code'),
        el('p', savedCert.studentName + ' · ' + savedCert.oficioLabel + ' · Promedio ' + savedCert.avgScore + '/100', 'gml-sub'),
        el('div', [openLink, dlQr], 'gml-row'),
      ]);
      info.style.flex = '1';
      info.style.minWidth = '200px';
      root.append(el('div', [qrImg, info], 'gml-cert-out'));
    }

    root.append(el('p', 'Nota honesta: este certificado acredita que completaste los 4 simuladores prácticos de KELO Academy; no incluye aval de empleadores externos.', 'gml-note'));
  }

  // 3. COMUNIDAD Y RANKING SEMANAL POR BARRIO Y OFICIO
  function renderCommunityPanel(root) {
    const stats = computeWeeklyStats(storage);
    const prefs = readCommunityPrefs(storage) || {};
    const oficio = oficioById(readOficio(storage) || 'otro');

    root.append(
      el('h3', 'Comunidad semanal por barrio y oficio', 'gml-title'),
      el('p', 'Opcional y anónimo por defecto. Participa solo si quieres sumar puntos para tu barrio esta semana.', 'gml-sub')
    );

    const boardSlot = el('div', [el('p', 'Cargando ranking semanal…', 'gml-note')]);
    root.append(boardSlot);

    const loadBoard = async () => {
      const res = await apiJson('/api/community/leaderboard');
      boardSlot.replaceChildren();
      if (!res.ok) {
        boardSlot.append(el('p', res.error || 'No se pudo cargar la comunidad ahora.', 'gml-note'));
        return;
      }
      if (res.weeklyChallenge) {
        boardSlot.append(
          el('p', '🔥 ' + res.weeklyChallenge.title, 'gml-msg-en'),
          el('p', res.weeklyChallenge.description + ' · Tu avance: ' + stats.daysThisWeek + '/' + res.weeklyChallenge.targetDays + ' días, ' + stats.simsPassed + '/' + res.weeklyChallenge.targetSims + ' simuladores.', 'gml-sub')
        );
      }
      if (!res.totalMembers) {
        boardSlot.append(el('p', 'Todavía no hay alumnos en el ranking de esta semana (' + res.weekId + '). ¡Sé el primero de tu barrio!', 'gml-banner'));
      } else {
        if (res.boroughRanking?.length) {
          boardSlot.append(el('p', 'BARRIOS ESTA SEMANA (' + res.weekId + ')', 'gml-kicker'));
          const bl = el('ul', undefined, 'gml-list');
          res.boroughRanking.forEach((b, i) => {
            bl.append(el('li', [
              el('span', (i + 1) + '. ' + b.label + ' (' + b.members + ')'),
              el('strong', b.points + ' pts'),
            ]));
          });
          boardSlot.append(bl);
        }
        if (res.oficioRanking?.length) {
          boardSlot.append(el('p', 'OFICIOS ESTA SEMANA', 'gml-kicker'));
          const ol = el('ul', undefined, 'gml-list');
          res.oficioRanking.forEach((o, i) => {
            ol.append(el('li', [
              el('span', (i + 1) + '. ' + o.label + ' (' + o.members + ')'),
              el('strong', o.points + ' pts'),
            ]));
          });
          boardSlot.append(ol);
        }
      }
    };
    loadBoard();

    // Opt-in form
    const aliasInput = document.createElement('input');
    aliasInput.type = 'text';
    aliasInput.className = 'gml-input';
    aliasInput.maxLength = 24;
    aliasInput.placeholder = 'Tu alias (ej. Carlos_BX)';
    aliasInput.value = prefs.alias || '';

    const boroughSel = document.createElement('select');
    boroughSel.className = 'gml-select';
    for (const [val, label] of BOROUGHS) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      if (prefs.borough === val) opt.selected = true;
      boroughSel.append(opt);
    }

    const fb = el('p', '', 'gml-feedback');
    const joinBtn = btn(prefs.alias ? 'Actualizar mis puntos (' + stats.weeklyPoints + ' pts)' : 'Sumarme al ranking semanal', async () => {
      const alias = aliasInput.value.trim();
      if (alias.length < 2) {
        fb.className = 'gml-feedback';
        fb.textContent = 'Elige un alias de al menos 2 letras.';
        return;
      }
      joinBtn.disabled = true;
      const memberId = getOrCreateMemberId(storage);
      const res = await apiJson('/api/community/checkin', {
        method: 'POST',
        body: {
          memberId,
          alias,
          borough: boroughSel.value,
          oficioId: oficio?.id || 'otro',
          weeklyPoints: stats.weeklyPoints,
          daysThisWeek: stats.daysThisWeek,
          simsPassed: stats.simsPassed,
        },
      });
      joinBtn.disabled = false;
      if (res.ok) {
        writeCommunityPrefs(storage, { memberId, alias, borough: boroughSel.value });
        fb.className = 'gml-feedback is-ok';
        fb.textContent = '¡Listo! Ya sumaste puntos para ' + res.borough + '.';
        loadBoard();
      } else {
        fb.className = 'gml-feedback';
        fb.textContent = res.error || 'No se pudo enviar ahora.';
      }
    }, 'gml-btn');

    root.append(el('div', [aliasInput, boroughSel, joinBtn], 'gml-row'), fb);
  }

  // 4. SINCRONIZACIÓN ENTRE DISPOSITIVOS SIN CONTRASEÑA
  function renderSyncPanel(root) {
    let savedCode = '';
    try { savedCode = storage?.getItem?.(SYNC_CODE_KEY) || ''; } catch {}

    root.append(
      el('h3', 'Guarda tu progreso entre dispositivos', 'gml-title'),
      el('p', 'Sin contraseña ni datos personales. Genera tu código personal y ábrelo en otro teléfono o computadora para unir tu progreso sin perder nada.', 'gml-sub')
    );

    const fb = el('p', '', 'gml-feedback');

    if (savedCode) {
      const syncLink = (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://keloacademy.com/academy/') + '?view=ganar-mas&sync=' + encodeURIComponent(savedCode);
      root.append(
        el('div', savedCode, 'gml-code'),
        el('div', [
          btn('Sincronizar ahora', async () => {
            fb.className = 'gml-feedback';
            fb.textContent = 'Sincronizando y uniendo progreso…';
            const res = await apiJson('/api/sync/push', {
              method: 'POST',
              body: { code: savedCode, payload: collectLocalSnapshot(storage) },
            });
            if (res.ok && res.payload) {
              applyMergedSnapshot(storage, res.payload);
              fb.className = 'gml-feedback is-ok';
              fb.textContent = '✓ Progreso sincronizado y respaldado en el servidor.';
              onProgressChanged?.();
            } else {
              fb.textContent = res.error || 'No se pudo sincronizar ahora.';
            }
          }, 'gml-btn'),
          btn('Copiar enlace personal', async () => {
            try {
              await navigator.clipboard.writeText(syncLink);
              fb.className = 'gml-feedback is-ok';
              fb.textContent = '✓ Enlace copiado. Ábrelo en tu otro teléfono para pasar tu progreso.';
            } catch {
              fb.className = 'gml-feedback';
              fb.textContent = 'Enlace: ' + syncLink;
            }
          }, 'gml-btn alt'),
        ], 'gml-row')
      );
    } else {
      const createBtn = btn('Crear mi código personal', async () => {
        createBtn.disabled = true;
        fb.className = 'gml-feedback';
        fb.textContent = 'Creando tu respaldo…';
        const res = await apiJson('/api/sync/create', {
          method: 'POST',
          body: { payload: collectLocalSnapshot(storage) },
        });
        createBtn.disabled = false;
        if (res.ok && res.code) {
          try { storage?.setItem?.(SYNC_CODE_KEY, res.code); } catch {}
          renderPanel();
        } else {
          fb.textContent = res.error || 'No se pudo crear el código ahora.';
        }
      }, 'gml-btn');
      root.append(el('div', [createBtn], 'gml-row'));
    }

    const codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.className = 'gml-input';
    codeInput.placeholder = '¿Ya tienes código? Ej. KELO-7H4K-9M2P';
    const linkBtn = btn('Unir este dispositivo', async () => {
      const code = codeInput.value.trim().toUpperCase();
      if (!/^KELO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
        fb.className = 'gml-feedback';
        fb.textContent = 'Formato esperado: KELO-XXXX-XXXX.';
        return;
      }
      linkBtn.disabled = true;
      fb.className = 'gml-feedback';
      fb.textContent = 'Uniendo progreso de forma segura…';
      const res = await apiJson('/api/sync/push', {
        method: 'POST',
        body: { code, payload: collectLocalSnapshot(storage) },
      });
      linkBtn.disabled = false;
      if (res.ok && res.payload) {
        applyMergedSnapshot(storage, res.payload);
        try { storage?.setItem?.(SYNC_CODE_KEY, code); } catch {}
        fb.className = 'gml-feedback is-ok';
        fb.textContent = '✓ Dispositivo unido sin perder tus días completados.';
        onProgressChanged?.();
        renderPanel();
      } else {
        fb.textContent = res.error || 'No encontramos ese código.';
      }
    }, 'gml-btn alt');

    root.append(el('div', [codeInput, linkBtn], 'gml-row'), fb);
  }

  // 5. PRÁCTICA POR WHATSAPP SIN API (funciona incluso sin servidor)
  function renderWhatsAppPanel(root) {
    const stats = computeWeeklyStats(storage);
    const oficio = oficioById(readOficio(storage) || 'otro');
    const savedCert = readSavedCert(storage);
    const firstPhrase = dayObj?.phrases?.[0];
    const enLine = firstPhrase?.[0] || 'Could you please speak a little slower?';
    const esLine = firstPhrase?.[1] || '¿Podría hablar un poco más despacio, por favor?';

    const dailyMsg = [
      '📚 Mi práctica diaria de Inglés para Ganar Más (' + (oficio?.label || 'Trabajo') + '):',
      '🇬🇧 "' + enLine + '"',
      '🇪🇸 ' + esLine,
      '',
      '👉 Reto: dilo en voz alta 3 veces hoy antes de empezar el turno.',
      'https://keloacademy.com/academy/?view=ganar-mas',
    ].join('\n');

    const achievementLines = [
      '🔥 Mi avance real en Inglés para Ganar Más:',
      '• Días completados: ' + stats.daysDone + '/30',
      '• Simuladores laborales aprobados: ' + stats.simsPassed + '/4',
    ];
    if (savedCert?.verifyUrl) {
      achievementLines.push('• Certificado verificable: ' + savedCert.verifyUrl);
    }
    achievementLines.push('https://keloacademy.com/academy/?view=ganar-mas');

    const waDaily = el('a', '💬 Practicar por WhatsApp hoy', 'gml-btn wa');
    waDaily.href = 'https://wa.me/?text=' + encodeURIComponent(dailyMsg);
    waDaily.target = '_blank';
    waDaily.rel = 'noopener noreferrer';

    const waShare = el('a', 'Compartir mi logro real', 'gml-btn alt');
    waShare.href = 'https://wa.me/?text=' + encodeURIComponent(achievementLines.join('\n'));
    waShare.target = '_blank';
    waShare.rel = 'noopener noreferrer';

    root.append(
      el('h3', 'Práctica diaria por WhatsApp', 'gml-title'),
      el('p', 'Mándate la frase de hoy a tus Mensajes guardados o practícala con un compañero de trabajo. No usa envíos automáticos.', 'gml-sub'),
      el('p', 'Frase lista para hoy: "' + enLine + '" (' + esLine + ')', 'gml-msg-en'),
      el('div', [waDaily, waShare], 'gml-row')
    );
  }

  renderPanel();

  // Check server health quietly in background (graceful degradation)
  apiJson('/api/health', { timeoutMs: 6000 }).then(res => {
    if (res.ok) {
      serverOnline = true;
      tutorReady = Boolean(res.tutorAvailable);
      statusEl.textContent = tutorReady ? '● En línea · Tutor IA listo' : '● En línea';
      statusEl.className = 'gml-status is-ok';
    } else {
      serverOnline = false;
      statusEl.textContent = 'Modo sin conexión (WhatsApp y curso local activos)';
      statusEl.className = 'gml-status is-off';
    }
  });

  // Auto-sync if ?sync=KELO-... is in URL
  maybeAutoSyncFromUrl(storage).then(syncRes => {
    if (syncRes?.ok) {
      bannerSlot.replaceChildren(el('p', '✓ Progreso sincronizado desde tu código ' + syncRes.code + '.', 'gml-banner'));
      onProgressChanged?.();
    }
  });

  wrap._refresh = () => renderPanel();
  return wrap;
}
