'use strict';
// MODO AUDIENCIA (orden del fundador 2026-12-13 11:17 ET): Muse interactúa
// con la audiencia por un comando suyo y él se dedica a otra cosa.
// Juego de la frase A/B + votación de historia + comandos + alertas de
// apoyo + saludo con voz + meta + top supporter + tren de impulso.
// Por defecto APAGADO: solo juega cuando el fundador lo manda (manifiesto
// de Muse o botón del panel) y se apaga solo al cumplir la duración o al
// detenerse el directo. Sin apuestas, sin premios monetarios, sin humillar:
// puntos locales y progreso de aprendizaje.
// Entrada/salida de chat ENCHUFABLES y conformes: conector oficial de Kick
// (app Developer + webhooks, pendiente de su 2FA) e inyector local de
// prueba. Nada de scraping, nada de automatizar login. Sin credencial
// válida el bot NO escribe; la respuesta sale en pantalla (overlay).
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

// Banco de retos: error concreto en situación USA real -> ¿A o B? La frase
// que salva es el pago. Cero jerga gramatical. [tema, situación, A, B, ok, frase]
const RETOS = [
  ['trabajo', 'Tu jefe pregunta tu nombre y quieres sonar bien:', 'I call me Kelffren', 'My name is Kelffren', 'b', 'My name is…'],
  ['banco', 'En el banco te cobran de más y quieres el recibo:', 'Give me paper', 'Can I get a receipt, please?', 'b', 'Can I get a receipt, please?'],
  ['restaurante', 'El mesero pregunta qué quieres tomar:', 'I want water', 'Can I have some water, please?', 'b', 'Can I have…, please?'],
  ['doctor', 'Te duele la cabeza desde ayer:', 'I have pain head', 'I have a headache', 'b', 'I have a headache'],
  ['tienda', 'Buscas el precio de algo sin etiqueta:', 'How much is this?', 'How many is this?', 'a', 'How much is this?'],
  ['trabajo', 'Llegas tarde y tu jefe te mira:', 'Sorry, I am late', 'Sorry, I late am', 'a', 'Sorry, I am late'],
  ['escuela', 'La maestra de tu hijo habla muy rápido:', 'Speak slow', 'Could you speak slowly, please?', 'b', 'Could you speak slowly, please?'],
  ['calle', 'Estás perdido y pides ayuda:', 'Where is the train station?', 'Where the train station is?', 'a', 'Where is…?'],
  ['banco', 'Quieres abrir una cuenta:', 'I want open account', 'I would like to open an account', 'b', 'I would like to…'],
  ['restaurante', 'La comida llegó fría:', 'This is cold, change it', 'Excuse me, this is cold. Could you heat it up?', 'b', 'Excuse me, this is cold'],
  ['doctor', 'Necesitas una cita para mañana:', 'I need appointment tomorrow', 'Can I make an appointment for tomorrow?', 'b', 'Can I make an appointment?'],
  ['trabajo', 'No entendiste la orden de tu jefe:', 'What?', 'Sorry, could you repeat that?', 'b', 'Could you repeat that?'],
  ['tienda', 'Quieres pagar con tarjeta:', 'Can I pay by card?', 'Can I pay with card money?', 'a', 'Can I pay by card?'],
  ['casa', 'El casero no arregla la calefacción:', 'No heat in my apartment', 'There is no heat in my apartment', 'b', 'There is no heat'],
  ['calle', 'El autobús ya pasó y preguntas por el próximo:', 'When is the next bus?', 'When the next bus comes?', 'a', 'When is the next bus?'],
  ['escuela', 'Tu hijo faltó y avisas a la escuela:', 'My son is sick today', 'My son sick is today', 'a', 'My son is sick today'],
  ['banco', 'Ves un cargo que no reconoces:', 'I do not recognize this charge', 'This charge is not mine recognize', 'a', 'I do not recognize this charge'],
  ['restaurante', 'Pides la cuenta sin sonar seco:', 'The check, now', 'Could we get the check, please?', 'b', 'Could we get the check, please?'],
  ['trabajo', 'Te ofrecen horas extra y no puedes:', 'I cannot today, sorry', 'I can not to today', 'a', 'I cannot today, sorry'],
  ['doctor', 'Te preguntan si tienes alergias:', 'I am allergic to penicillin', 'I have allergic penicillin', 'a', 'I am allergic to…'],
  ['tienda', 'Buscas una talla más grande:', 'Do you have this in a bigger size?', 'You have more big?', 'a', 'Do you have this in a bigger size?'],
  ['calle', 'Un policía te para y cooperas tranquilo:', 'Here is my license, officer', 'Take license, police', 'a', 'Here is my license, officer'],
  ['casa', 'Quieres saber si el alquiler incluye luz:', 'Does the rent include electricity?', 'Rent includes light yes?', 'a', 'Does the rent include electricity?'],
  ['escuela', 'Pides un traductor para la reunión:', 'I need an interpreter, please', 'I need translate person', 'a', 'I need an interpreter, please'],
  ['banco', 'El cajero se quedó con tu tarjeta:', 'The ATM kept my card', 'Machine eat my card', 'a', 'The ATM kept my card'],
  ['restaurante', 'Tienes alergia al maní y avisas:', 'I am allergic to peanuts', 'Peanuts kill me maybe', 'a', 'I am allergic to peanuts'],
  ['trabajo', 'Pides un día libre con respeto:', 'Can I take Friday off?', 'Friday I no come', 'a', 'Can I take Friday off?'],
  ['doctor', 'El dolor empezó hace tres días:', 'It started three days ago', 'It start three days before now', 'a', 'It started three days ago'],
  ['tienda', 'Quieres devolver algo sin recibo:', 'Can I return this without a receipt?', 'I return this, no paper', 'a', 'Can I return this without a receipt?'],
  ['calle', 'Preguntas si ese tren va al Bronx:', 'Does this train go to the Bronx?', 'This train Bronx go?', 'a', 'Does this train go to the Bronx?'],
  ['casa', 'Hay una fuga de agua en tu cocina:', 'There is a water leak in my kitchen', 'Water fall kitchen', 'a', 'There is a water leak'],
  ['escuela', 'Quieres hablar con la maestra:', 'Can I speak with the teacher?', 'I speak teacher now', 'a', 'Can I speak with the teacher?'],
].map(([tema, situacion, a, b, ok, frase], i) => ({ id: `reto-${i + 1}`, tema, situacion, a, b, ok, frase }));

const INSULTOS = ['puta', 'puto', 'mierda', 'cabron', 'cabrón', 'pendejo', 'idiota', 'estupido', 'estúpido',
  'fuck', 'shit', 'bitch', 'asshole', 'nigger', 'maricon', 'maricón'];
const RE_ENLACE = /(https?:\/\/|www\.|\.com\b|\.net\b|\.io\b)/i;
const RE_PRIVADO = /([\w.+-]+@[\w-]+\.[\w.]+|\b\d{3}[- ]?\d{3}[- ]?\d{4}\b|\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b)/;

function contieneInsulto(t) {
  const s = ` ${String(t || '').toLowerCase()} `;
  return INSULTOS.some((w) => s.includes(w));
}
// Nombre seguro para pantalla: sin enlaces, sin insultos, corto.
function limpiarNombre(raw) {
  let n = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  if (!n || RE_ENLACE.test(n) || contieneInsulto(n) || RE_PRIVADO.test(n)) return 'amigo de KELO';
  return n;
}
// Texto de donante/anuncio listo para leer o mostrar, o null si no pasa.
function moderarTexto(raw, max = 140) {
  let t = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, max);
  if (!t) return null;
  if (RE_ENLACE.test(t) || contieneInsulto(t) || RE_PRIVADO.test(t)) return null;
  return t;
}
const hoy = (t) => new Date(t).toISOString().slice(0, 10);

// --- Saludo con voz (TTS) sin instalar nada en su PC ---
// Windows: voz del sistema (SAPI) vía PowerShell. macOS: say. Linux:
// espeak-ng si ya existe. Si no hay, devuelve ok:false y la alerta visual
// sigue funcionando; el límite se declara en el panel, no se finge.
function sintetizarVoz(texto, destino, { platform = process.platform, exec = execFile } = {}) {
  return new Promise((resolve) => {
    const t = moderarTexto(texto, 180);
    if (!t) return resolve({ ok: false, motivo: 'texto no pasó la moderación' });
    try { fs.mkdirSync(path.dirname(destino), { recursive: true }); } catch {}
    const fin = (e) => resolve(e ? { ok: false, motivo: 'sin voz del sistema disponible' } : { ok: true, archivo: destino });
    if (platform === 'win32') {
      const ps = `Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; ` +
        `$s.SetOutputToWaveFile('${destino.replace(/'/g, "''")}'); $s.Speak([Console]::In.ReadToEnd()); $s.Dispose()`;
      const p = exec('powershell', ['-NoProfile', '-Command', ps], { timeout: 20000 }, fin);
      p.stdin?.end(t);
    } else if (platform === 'darwin') {
      exec('say', ['-o', destino, t], { timeout: 20000 }, fin);
    } else {
      exec('espeak-ng', ['-v', 'es', '-w', destino, t], { timeout: 20000 }, fin);
    }
  });
}

// --- Conectores enchufables de chat/eventos (conformes, sin bypass) ---
// Kick oficial: app Developer + webhooks (pendiente 2FA del fundador) y bot
// con credencial guardada fuera del repo (variable de entorno en su PC).
// Sin eso: estado «sin conexión a Kick», no lee ni escribe. La lectura
// pública sin credencial de Kick no es una vía oficial estable para bots,
// así que no se usa scraping: se declara el límite.
class ConectorKick {
  constructor({ clientId = process.env.KELO_KICK_CLIENT_ID || '', botToken = process.env.KELO_KICK_BOT_TOKEN || '' } = {}) {
    this.configurado = Boolean(clientId && botToken);
    this.botToken = botToken; // nunca se devuelve ni se registra
  }
  estado() {
    return this.configurado
      ? { conectado: false, detalle: 'credencial presente; falta completar la autorización oficial de Kick' }
      : { conectado: false, detalle: 'sin conexión a Kick: falta la app Developer (tu 2FA) y el bot' };
  }
  async enviarChat() {
    if (!this.configurado) return { ok: false, motivo: 'sin conexión a Kick' };
    return { ok: false, motivo: 'autorización oficial de Kick aún no completada' };
  }
}

const TIPOS_APOYO = ['follow', 'sub', 'gift', 'kicks', 'raid', 'tip'];
const ETIQUETA_EVENTO = {
  follow: '¡Nuevo seguidor!', sub: '¡Nueva suscripción!', gift: '¡Sub regalada!',
  kicks: '¡KICKs para KELO!', raid: '¡Llegó una raid!', tip: '¡Propina para KELO!',
};

class Audiencia {
  constructor({ now = () => Date.now(), rng = Math.random, persistir = () => {}, estadoGuardado = null,
    onCambio = () => {}, contexto = () => ({}), bot = new ConectorKick(), voz = sintetizarVoz,
    dataDir = null } = {}) {
    this.now = now; this.rng = rng; this.persistir = persistir; this.onCambio = onCambio;
    this.contexto = contexto; this.bot = bot; this.voz = voz; this.dataDir = dataDir;
    const g = estadoGuardado || {};
    this.puntos = g.puntos || {};            // usuario -> {total, noche, fecha, aciertos, racha}
    this.apoyo = g.apoyo || {};              // usuario -> {total, noche, fecha}
    this.meta = g.meta || { tipo: 'seguidores', objetivo: 100, actual: 0 };
    this.config = { ttsMin: 5, enlaceApoyo: '', precioSaludo: 5, precioHistoria: 10, precioReto: 15,
      duracionRetoSeg: 45, enlaceLibro: '', enlaceCurso: '', ...(g.config || {}) };
    this.retosUsados = g.retosUsados || [];
    this.activo = false; this.hasta = 0; this.fase = 'idle'; // idle|reto|resultado|votacion
    this.ronda = null; this.votacion = null; this.anuncio = null; this.anuncioHasta = 0;
    this.alertas = []; this.alertaActual = null; this.alertaHasta = 0; this.pausaAlertas = false;
    this.tren = { nivel: 0, hasta: 0, apoyos: 0 };
    this.ultimoComando = new Map(); // usuario -> ts (anti-spam)
    this.ultimaRespuestaOverlay = null;
    this._audioPendiente = null; // {archivo} TTS o {tono:true} para el motor
  }
  _guardar() {
    this.persistir({ puntos: this.puntos, apoyo: this.apoyo, meta: this.meta,
      config: this.config, retosUsados: this.retosUsados });
  }
  _cambio() { try { this.onCambio(this.estado()); } catch {} }

  activar({ duracionMin = 60 } = {}) {
    this.activo = true;
    this.hasta = this.now() + Math.max(1, Math.min(720, Number(duracionMin) || 60)) * 60000;
    this._cambio();
    return this.estado();
  }
  desactivar(motivo = 'parado') {
    this.activo = false; this.fase = 'idle'; this.ronda = null; this.votacion = null;
    this.alertaActual = null; this.alertas = []; this.anuncio = null;
    this.motivoApagado = motivo;
    this._cambio();
    return this.estado();
  }
  // Reloj del modo: lo llama el servidor cada segundo. Devuelve true si
  // cambió algo visible en pantalla (para reaplicar la capa una sola vez).
  tick() {
    if (!this.activo) return false;
    const t = this.now();
    let cambio = false;
    if (t >= this.hasta) { this.desactivar('duración cumplida'); return true; }
    if (this.fase === 'reto' && t >= this.ronda.fin) { this._cerrarReto(); cambio = true; }
    else if (this.fase === 'resultado' && t >= this.ronda.hasta) {
      this.fase = 'idle'; this.ronda = null; cambio = true;
    } else if (this.fase === 'votacion' && t >= this.votacion.fin) { this._cerrarVotacion(); cambio = true; }
    if (this.anuncio && t >= this.anuncioHasta) { this.anuncio = null; cambio = true; }
    if (this.alertaActual && t >= this.alertaHasta) { this.alertaActual = null; cambio = true; }
    if (!this.alertaActual && this.alertas.length && !this.pausaAlertas && this.fase !== 'reto' && this.fase !== 'votacion') {
      this._mostrarAlerta(this.alertas.shift()); cambio = true;
    }
    if (this.tren.nivel > 0 && t >= this.tren.hasta) { this.tren = { nivel: 0, hasta: 0, apoyos: 0 }; cambio = true; }
    if (cambio) this._cambio();
    return cambio;
  }

  _elegirReto() {
    const ctx = this.contexto() || {};
    let libres = RETOS.filter((r) => !this.retosUsados.includes(r.id));
    if (!libres.length) { this.retosUsados = []; libres = RETOS; }
    const delTema = ctx.tema ? libres.filter((r) => r.tema === ctx.tema) : [];
    const bolsa = delTema.length ? delTema : libres;
    const reto = bolsa[Math.floor(this.rng() * bolsa.length)];
    this.retosUsados.push(reto.id); this._guardar();
    return reto;
  }
  retoAhora({ duracionSeg } = {}) {
    if (!this.activo) this.activar({});
    const seg = Math.max(15, Math.min(180, Number(duracionSeg) || this.config.duracionRetoSeg || 45));
    const reto = this._elegirReto();
    this.fase = 'reto';
    this.ronda = { reto, inicio: this.now(), fin: this.now() + seg * 1000, seg, respuestas: new Map(), ganador: null };
    this._cambio();
    return this.estado();
  }
  _cerrarReto() {
    const { reto, respuestas } = this.ronda;
    let ganador = null;
    for (const r of respuestas.values()) if (r.correcta && (!ganador || r.ts < ganador.ts)) ganador = r;
    this.ronda.ganador = ganador;
    this.fase = 'resultado';
    this.ronda.hasta = this.now() + 12000;
    this._guardar();
  }
  votacionAhora() {
    if (!this.activo) this.activar({});
    const ctx = this.contexto() || {};
    const opciones = (ctx.opcionesVotacion || []).slice(0, 2);
    if (opciones.length < 2) {
      this.anunciar('Aún no hay dos historias para votar');
      return this.estado();
    }
    this.fase = 'votacion';
    this.votacion = { opciones, fin: this.now() + 45000, votos: new Map(), ganadora: null };
    this._cambio();
    return this.estado();
  }
  _cerrarVotacion() {
    const cuenta = [0, 0];
    for (const v of this.votacion.votos.values()) cuenta[v] += 1;
    const idx = cuenta[1] > cuenta[0] ? 1 : 0;
    this.votacion.ganadora = this.votacion.opciones[idx];
    this.votacion.cuenta = cuenta;
    this.fase = 'resultado';
    this.ronda = { hasta: this.now() + 10000, votacion: true };
    try { this.contexto()?.ponerSiguiente?.(this.votacion.ganadora.id); } catch {}
  }
  anunciar(texto) {
    const t = moderarTexto(texto, 90);
    if (!t) return this.estado();
    if (!this.activo) this.activar({ duracionMin: 5 });
    this.anuncio = t; this.anuncioHasta = this.now() + 60000; // 60 s: 15 s se perdía entre reinicio del alimentador y retardo HLS (verificado en directo 2026-12-14)
    this._cambio();
    return this.estado();
  }

  _jugador(nombre) {
    const f = hoy(this.now());
    const j = this.puntos[nombre] || { total: 0, noche: 0, fecha: f, aciertos: 0, racha: 0 };
    if (j.fecha !== f) { j.noche = 0; j.fecha = f; }
    this.puntos[nombre] = j;
    return j;
  }
  ranking(n = 5) {
    return Object.entries(this.puntos)
      .map(([nombre, j]) => ({ nombre, puntos: j.fecha === hoy(this.now()) ? j.noche : 0, total: j.total, racha: j.racha }))
      .filter((x) => x.puntos > 0 || x.total > 0)
      .sort((a, b) => b.puntos - a.puntos || b.total - a.total).slice(0, n);
  }
  topApoyo(n = 5) {
    return Object.entries(this.apoyo)
      .map(([nombre, a]) => ({ nombre, noche: a.fecha === hoy(this.now()) ? a.noche : 0, total: a.total }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.noche - a.noche || b.total - a.total).slice(0, n);
  }

  // Mensaje de chat (Kick oficial o inyector local). Devuelve qué se hizo.
  async mensajeChat({ usuario, texto } = {}) {
    const nombre = limpiarNombre(usuario);
    const t = String(texto || '').trim();
    if (!this.activo || !t) return { ok: false, motivo: this.activo ? 'mensaje vacío' : 'modo audiencia apagado' };
    const bajo = t.toLowerCase();
    if (bajo.startsWith('!')) return this._comando(nombre, bajo);
    if (this.fase === 'reto' && this.ronda && this.now() < this.ronda.fin) {
      if (this.ronda.respuestas.has(nombre)) return { ok: false, motivo: 'ya respondiste esta ronda' };
      const letra = bajo.replace(/[^ab]/g, '');
      let eleccion = null;
      if (/^[ab]$/.test(bajo) || /^[ab][).! ]/.test(bajo)) eleccion = bajo[0];
      else if (bajo.includes(this.ronda.reto.a.toLowerCase().slice(0, 18))) eleccion = 'a';
      else if (bajo.includes(this.ronda.reto.b.toLowerCase().slice(0, 18))) eleccion = 'b';
      if (!eleccion) return { ok: false, motivo: 'responde A o B' };
      const correcta = eleccion === this.ronda.reto.ok;
      const ts = this.now();
      this.ronda.respuestas.set(nombre, { nombre, eleccion, correcta, ts });
      const j = this._jugador(nombre);
      let puntos = 0;
      if (correcta) {
        const rapidez = Math.max(0, Math.round(50 * (this.ronda.fin - ts) / (this.ronda.seg * 1000)));
        j.racha += 1; j.aciertos += 1;
        puntos = 100 + rapidez + Math.min(50, (j.racha - 1) * 10);
        j.total += puntos; j.noche += puntos;
      } else j.racha = 0;
      this._guardar();
      return { ok: true, tipo: 'respuesta', correcta, puntos };
    }
    if (this.fase === 'votacion' && this.votacion && this.now() < this.votacion.fin) {
      if (!/^[12]$/.test(bajo)) return { ok: false, motivo: 'vota 1 o 2' };
      if (this.votacion.votos.has(nombre)) return { ok: false, motivo: 'ya votaste' };
      this.votacion.votos.set(nombre, Number(bajo) - 1);
      return { ok: true, tipo: 'voto' };
    }
    return { ok: false, motivo: 'sin ronda abierta' };
  }

  async _comando(nombre, bajo) {
    const t = this.now();
    if (t - (this.ultimoComando.get(nombre) || 0) < 10000)
      return { ok: false, motivo: 'espera unos segundos entre comandos' };
    this.ultimoComando.set(nombre, t);
    const ctx = this.contexto() || {};
    const cmd = bajo.split(/\s+/)[0];
    let respuesta = null;
    if (cmd === '!nuevo') respuesta = ctx.enlaceNuevo ? `Video nuevo en YouTube: ${ctx.enlaceNuevo}` : 'Escanea el QR en pantalla para el video completo';
    else if (cmd === '!libro') respuesta = ctx.enlaceLibro || 'Comenta 100 y te mandamos el libro';
    else if (cmd === '!curso') respuesta = ctx.enlaceCurso || 'Tu ruta de 30 días está en KELO Academy';
    else if (cmd === '!puntos') { const j = this._jugador(nombre); respuesta = `${nombre}: ${j.noche} puntos esta noche · ${j.total} en total · racha ${j.racha}`; }
    else if (cmd === '!ranking') {
      const r = this.ranking(5);
      respuesta = r.length ? 'Ranking: ' + r.map((x, i) => `${i + 1}. ${x.nombre} ${x.puntos}`).join(' · ') : 'Aún no hay puntos: ¡responde el próximo reto A o B!';
    } else if (cmd === '!apoyo') {
      const c = this.config;
      respuesta = `Apoya KELO: saludo con voz $${c.precioSaludo} · elige la próxima historia $${c.precioHistoria} · reto dedicado $${c.precioReto}` +
        (c.enlaceApoyo ? ` · ${c.enlaceApoyo}` : ' · subs y KICKs por Kick');
    } else return { ok: false, motivo: 'comando no conocido' };
    this.ultimaRespuestaOverlay = respuesta;
    this.anunciar(respuesta.slice(0, 90));
    // En chat solo si hay bot conectado; identidad equipo KELO, nunca el fundador.
    const envio = await this.bot.enviarChat(`Equipo KELO · ${respuesta}`).catch(() => ({ ok: false }));
    return { ok: true, tipo: 'comando', respuesta, enChat: Boolean(envio?.ok) };
  }

  // Evento de apoyo entrante (Kick/tips/inyector): interfaz única.
  evento({ tipo, nombre, cantidad = 0, mensaje = '' } = {}) {
    if (!TIPOS_APOYO.includes(tipo)) return { ok: false, motivo: 'tipo de evento no válido' };
    const quien = limpiarNombre(nombre);
    const cant = Math.max(0, Number(cantidad) || 0);
    const msg = moderarTexto(mensaje, 140);
    if (!this.activo) this.activar({ duracionMin: 60 });
    // Apoyo y meta
    const f = hoy(this.now());
    const a = this.apoyo[quien] || { total: 0, noche: 0, fecha: f };
    if (a.fecha !== f) { a.noche = 0; a.fecha = f; }
    const valor = tipo === 'follow' ? 1 : tipo === 'raid' ? Math.max(1, cant) : Math.max(1, cant || 1);
    a.total += valor; a.noche += valor; this.apoyo[quien] = a;
    const metaTipo = { seguidores: ['follow', 'raid'], subs: ['sub', 'gift'], donaciones: ['tip', 'kicks'] }[this.meta.tipo] || [];
    let metaCelebrada = false;
    if (metaTipo.includes(tipo)) {
      this.meta.actual += tipo === 'follow' ? 1 : valor;
      if (this.meta.actual >= this.meta.objetivo && !this.meta.celebrada) { this.meta.celebrada = true; metaCelebrada = true; }
    }
    // Tren de impulso: apoyos seguidos suben nivel y reinician la cuenta.
    const t = this.now();
    if (t < this.tren.hasta) this.tren.apoyos += 1; else { this.tren.apoyos = 1; this.tren.nivel = 0; }
    this.tren.nivel = Math.min(5, 1 + Math.floor(this.tren.apoyos / 3));
    this.tren.hasta = t + 5 * 60000;
    const desbloqueo = this.tren.apoyos === 3 ? '¡Tren nivel 2: reto extra para el chat!'
      : this.tren.apoyos === 6 ? '¡Tren nivel 3: el chat elige la próxima historia!'
      : this.tren.apoyos === 9 ? '¡Tren nivel 4: reto dedicado en camino!' : null;
    // Alerta en cola (no pisa el reto: tick la muestra al quedar libre).
    const conVoz = (tipo === 'tip' || tipo === 'kicks') && cant >= this.config.ttsMin && msg;
    this.alertas.push({ tipo, nombre: quien, cantidad: cant, mensaje: msg,
      titulo: ETIQUETA_EVENTO[tipo], conVoz: Boolean(conVoz), desbloqueo, metaCelebrada });
    this._guardar();
    this.tick();
    this._cambio();
    return { ok: true, tren: this.tren.nivel, meta: { ...this.meta } };
  }
  async _mostrarAlerta(alerta) {
    this.alertaActual = alerta;
    this.alertaHasta = this.now() + 7000;
    this._audioPendiente = { tono: true };
    if (alerta.conVoz && alerta.mensaje) {
      const destino = this.dataDir ? path.join(this.dataDir, 'audiencia', `voz-${this.now()}.wav`) : null;
      if (destino) {
        const r = await this.voz(`${alerta.nombre} dice: ${alerta.mensaje}`, destino).catch(() => ({ ok: false }));
        if (r?.ok) this._audioPendiente = { archivo: destino, tono: true };
        else alerta.vozNoDisponible = true;
      } else alerta.vozNoDisponible = true;
    }
    if (alerta.desbloqueo) this.anunciar(alerta.desbloqueo);
    if (alerta.metaCelebrada) this.anunciar('¡Meta alcanzada, familia KELO! Gracias');
    this._cambio();
  }
  // El motor consume el audio de alerta/TTS una sola vez al reaplicar capa.
  consumirAudio() { const a = this._audioPendiente; this._audioPendiente = null; return a; }
  pausarAlertas(pausa) { this.pausaAlertas = Boolean(pausa); this._cambio(); return this.estado(); }
  saltarAlerta() { this.alertaActual = null; this.alertaHasta = 0; this.tick(); this._cambio(); return this.estado(); }
  configurar(cambios = {}) {
    const num = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; };
    if (cambios.ttsMin !== undefined) this.config.ttsMin = num(cambios.ttsMin, 0, 10000, this.config.ttsMin);
    if (cambios.precioSaludo !== undefined) this.config.precioSaludo = num(cambios.precioSaludo, 0, 10000, this.config.precioSaludo);
    if (cambios.precioHistoria !== undefined) this.config.precioHistoria = num(cambios.precioHistoria, 0, 10000, this.config.precioHistoria);
    if (cambios.precioReto !== undefined) this.config.precioReto = num(cambios.precioReto, 0, 10000, this.config.precioReto);
    if (cambios.duracionRetoSeg !== undefined) this.config.duracionRetoSeg = num(cambios.duracionRetoSeg, 15, 180, 45);
    for (const k of ['enlaceLibro', 'enlaceCurso']) {
      if (typeof cambios[k] === 'string') {
        const e = cambios[k].trim().slice(0, 200);
        this.config[k] = /^https:\/\//.test(e) ? e : '';
      }
    }
    if (typeof cambios.enlaceApoyo === 'string') {
      const e = cambios.enlaceApoyo.trim().slice(0, 200);
      this.config.enlaceApoyo = /^https:\/\//.test(e) ? e : '';
    }
    if (cambios.meta && typeof cambios.meta === 'object') {
      const tipo = ['seguidores', 'subs', 'donaciones'].includes(cambios.meta.tipo) ? cambios.meta.tipo : this.meta.tipo;
      this.meta = { tipo, objetivo: Math.max(1, Number(cambios.meta.objetivo) || this.meta.objetivo),
        actual: Math.max(0, Number(cambios.meta.actual) || 0), celebrada: false };
    }
    this._guardar(); this._cambio();
    return this.estado();
  }

  // Lo que la capa de pantalla pinta. null = sin tarjeta de audiencia.
  overlaySpec() {
    if (!this.activo) return null;
    const meta = { ...this.meta, pct: Math.min(100, Math.round(100 * this.meta.actual / Math.max(1, this.meta.objetivo))) };
    const tren = this.tren.nivel > 0 && this.now() < this.tren.hasta
      ? { nivel: this.tren.nivel, seg: Math.ceil((this.tren.hasta - this.now()) / 1000) } : null;
    let tarjeta = null;
    if (this.alertaActual) {
      const a = this.alertaActual;
      tarjeta = { tipo: 'alerta', titulo: a.titulo,
        lineas: [`${a.nombre}${a.cantidad ? ` · ${a.cantidad}` : ''}`, a.mensaje || 'Gracias por apoyar KELO'] };
    } else if (this.fase === 'reto' && this.ronda) {
      const r = this.ronda.reto;
      tarjeta = { tipo: 'reto', titulo: 'RETO DE LA FRASE · A o B en el chat',
        lineas: [r.situacion, `A) ${r.a}`, `B) ${r.b}`],
        cuentaAtrasSeg: Math.max(0, Math.ceil((this.ronda.fin - this.now()) / 1000)) };
    } else if (this.fase === 'votacion' && this.votacion) {
      tarjeta = { tipo: 'votacion', titulo: 'EL CHAT ELIGE HISTORIA · vota 1 o 2',
        lineas: this.votacion.opciones.map((o, i) => `${i + 1}) ${o.titulo || o.nombre || o.id}`),
        cuentaAtrasSeg: Math.max(0, Math.ceil((this.votacion.fin - this.now()) / 1000)) };
    } else if (this.fase === 'resultado' && this.ronda?.votacion && this.votacion) {
      tarjeta = { tipo: 'resultado', titulo: 'GANÓ LA HISTORIA',
        lineas: [this.votacion.ganadora.titulo || this.votacion.ganadora.nombre || '', 'Va de siguiente en el directo'] };
    } else if (this.fase === 'resultado' && this.ronda) {
      const r = this.ronda.reto, g = this.ronda.ganador;
      tarjeta = { tipo: 'resultado', titulo: g ? `¡${g.nombre} acertó primero!` : 'Nadie acertó esta vez',
        lineas: [`La frase que salva: ${r.frase}`, ...this.ranking(3).map((x, i) => `${i + 1}. ${x.nombre} · ${x.puntos} pts`)] };
    } else if (this.anuncio) {
      tarjeta = { tipo: 'anuncio', titulo: 'EQUIPO KELO', lineas: [this.anuncio] };
    }
    if (!tarjeta && !tren) return { meta, tren: null, tarjeta: null };
    return { meta, tren, tarjeta };
  }

  estado() {
    const kick = this.bot.estado();
    return {
      activo: this.activo,
      estado: !this.activo ? 'apagado' : this.fase !== 'idle' ? 'jugando'
        : kick.conectado ? 'esperando chat' : 'sin conexión a Kick',
      hasta: this.activo ? new Date(this.hasta).toISOString() : null,
      fase: this.fase, kick,
      ranking: this.ranking(5), topApoyo: this.topApoyo(5),
      meta: { ...this.meta }, tren: { ...this.tren },
      alertasEnCola: this.alertas.length, alertaActual: this.alertaActual,
      pausaAlertas: this.pausaAlertas, config: { ...this.config },
      ultimaRespuesta: this.ultimaRespuestaOverlay,
    };
  }
}
module.exports = { Audiencia, ConectorKick, RETOS, TIPOS_APOYO, limpiarNombre, moderarTexto, sintetizarVoz };
