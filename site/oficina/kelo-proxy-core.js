/* Copyright 2026 KELO. MIT-style: own code, no third-party proxy code is vendored here.
   Pure logic of the KELO Web Proxy (URL encoding, HTML/CSS rewriting, safety headers, demo site).
   Loaded by kelo-proxy-sw.js with importScripts(), and by the unit tests with a plain import.
   It runs NO page scripts: rewriting only makes links and assets go back through the Service Worker; the real
   protection is the CSP + the iframe sandbox the window applies (scripts of a proxied page never run). */
(function (root, factory) { root.KeloProxyCore = factory(); })(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  // ---- URL <-> proxy path ------------------------------------------------------------------------------
  function b64urlEncode(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(text) {
    if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
    try {
      const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (e) { return null; }
  }
  /** Only plain http(s) pages can be proxied. Returns the normalized href or null. */
  function normalizeTarget(value) {
    try {
      const url = new URL(String(value));
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
      if (url.username || url.password) return null;
      url.hash = '';
      return url.href;
    } catch (e) { return null; }
  }
  /** prefix is "<scope>u/". The fragment (if any) stays outside the encoded part, so #anchors keep working. */
  function proxyUrl(prefix, target) {
    let url;
    try { url = new URL(target); } catch (e) { return '#'; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '#';
    const hash = url.hash; url.hash = '';
    return prefix + b64urlEncode(url.href) + hash;
  }
  /** The real URL behind a request to the proxy path; null when the URL is not one of ours.
      A form GET adds ?query to the proxy path: that query replaces the target's own query. */
  function targetFromProxyUrl(requestUrl, prefix) {
    if (typeof requestUrl !== 'string' || requestUrl.indexOf(prefix) !== 0) return null;
    const rest = requestUrl.slice(prefix.length);
    const cut = rest.search(/[?#]/);
    const encoded = cut === -1 ? rest : rest.slice(0, cut);
    const query = cut !== -1 && rest[cut] === '?' ? rest.slice(cut).split('#')[0] : '';
    const decoded = b64urlDecode(encoded);
    if (!decoded) return null;
    const base = normalizeTarget(decoded);
    if (!base) return null;
    if (!query || query === '?') return base;
    const url = new URL(base); url.search = query; return url.href;
  }

  // ---- URL rewriting -----------------------------------------------------------------------------------
  /** kind: 'nav' (a href, form action) or 'asset' (img src, css url). Unsafe schemes become "#" (nav) or are dropped. */
  function rewriteUrl(value, baseUrl, prefix, kind) {
    const v = String(value).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!v) return value;
    if (v[0] === '#') return v;
    if (/^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon)[;,]/i.test(v) && kind === 'asset') return v;
    if (/^(mailto|tel|sms):/i.test(v) && kind === 'nav') return v;
    if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^https?:/i.test(v)) return '#';
    try {
      const url = new URL(v, baseUrl);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return '#';
      return proxyUrl(prefix, url.href);
    } catch (e) { return '#'; }
  }
  function rewriteSrcset(value, baseUrl, prefix) {
    return String(value).split(/,\s+|,(?=[^\s]*\s+\d)/).map(function (part) {
      const m = /^\s*(\S+)(\s+[\d.]+[wx])?\s*$/.exec(part);
      return m ? rewriteUrl(m[1], baseUrl, prefix, 'asset') + (m[2] || '') : '';
    }).filter(Boolean).join(', ');
  }
  function rewriteCss(css, baseUrl, prefix) {
    // One pass: a URL that was just rewritten must never be matched (and encoded) a second time.
    return String(css)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/@import\s+(?:url\(\s*)?(["']?)([^"')\s;]+)\1\s*\)?|url\(\s*(["']?)([^"')]*)\3\s*\)/gi, function (m, q1, importUrl, q2, plainUrl) {
        const value = importUrl !== undefined ? importUrl : plainUrl;
        const out = 'url("' + rewriteUrl(value, baseUrl, prefix, 'asset').replace(/"/g, '%22') + '")';
        return importUrl !== undefined ? '@import ' + out : out;
      })
      .replace(/expression\s*\(|-moz-binding|behavior\s*:/gi, 'x-blocked');
  }

  // ---- HTML rewriting ----------------------------------------------------------------------------------
  const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  function decodeEntities(text) {
    return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
      if (e[0] === '#') { const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ''; }
      const hit = ENTITIES[e.toLowerCase()]; return hit === undefined ? m : hit;
    });
  }
  const escapeAttr = function (text) { return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
  const URL_ATTRS = { href: 'nav', src: 'asset', poster: 'asset', action: 'nav', background: 'asset', 'xlink:href': 'asset' };
  const DROP_ATTRS = /^(on[a-z]+|integrity|crossorigin|nonce|ping|srcdoc|formaction|formtarget|target|http-equiv|ping|sandbox|allow|referrerpolicy|loading|decoding|fetchpriority|autofocus)$/i;
  const TAG_RE = /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>`]+))?)*)\s*(\/?)>/g;
  const ATTR_RE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g;

  function rewriteTag(name, attrText, selfClose, baseUrl, prefix) {
    const tag = name.toLowerCase();
    const attrs = [];
    let m; ATTR_RE.lastIndex = 0;
    while ((m = ATTR_RE.exec(attrText))) attrs.push({ name: m[1].toLowerCase(), value: m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4], raw: m[0] });
    const has = function (n) { return attrs.some(function (a) { return a.name === n; }); };
    const out = [];
    let sawMethod = false;
    for (const a of attrs) {
      if (DROP_ATTRS.test(a.name)) continue;
      let value = a.value === undefined ? undefined : decodeEntities(a.value);
      if (tag === 'link' && a.name === 'rel') { out.push('rel="' + escapeAttr(value || '') + '"'); continue; }
      if (a.name === 'style' && value !== undefined) { out.push('style="' + escapeAttr(rewriteCss(value, baseUrl, prefix)) + '"'); continue; }
      if (a.name === 'srcset' || a.name === 'data-srcset' || a.name === 'imagesrcset') { out.push((a.name === 'data-srcset' ? 'srcset' : a.name) + '="' + escapeAttr(rewriteSrcset(value || '', baseUrl, prefix)) + '"'); continue; }
      if (a.name === 'data-src' && tag === 'img') { if (!has('src') || /^data:/i.test((attrs.find(function (x) { return x.name === 'src'; }) || {}).value || '')) out.push('src="' + escapeAttr(rewriteUrl(value || '', baseUrl, prefix, 'asset')) + '"'); continue; }
      if (a.name === 'src' && tag === 'img' && has('data-src') && /^data:/i.test(value || '')) continue;
      if (Object.prototype.hasOwnProperty.call(URL_ATTRS, a.name) && value !== undefined) {
        if (tag === 'form' && a.name === 'action') { out.push('action="' + escapeAttr(rewriteUrl(value, baseUrl, prefix, 'nav')) + '"'); continue; }
        out.push(a.name + '="' + escapeAttr(rewriteUrl(value, baseUrl, prefix, URL_ATTRS[a.name])) + '"'); continue;
      }
      if (tag === 'form' && a.name === 'method') { sawMethod = true; out.push('method="get"'); continue; }
      out.push(value === undefined ? a.name : a.name + '="' + escapeAttr(value) + '"');
    }
    if (tag === 'form') { if (!sawMethod) out.push('method="get"'); if (!has('action')) out.push('action="' + escapeAttr(proxyUrl(prefix, baseUrl)) + '"'); }
    return '<' + name + (out.length ? ' ' + out.join(' ') : '') + (selfClose ? ' /' : '') + '>';
  }

  /** Returns safe-to-render HTML whose links and assets point back to the proxy. Page scripts are removed. */
  function rewriteHtml(html, baseUrl, prefix) {
    let out = String(html)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|iframe|frame|frameset|object|embed|applet|template)\b[\s\S]*?<\/\1\s*>/gi, '')
      .replace(/<\/?(script|iframe|frame|frameset|object|embed|applet|template|noscript|base|portal)\b[^>]*>/gi, '')
      .replace(/<meta\b[^>]*(http-equiv|charset)[^>]*>/gi, '')
      .replace(/<link\b[^>]*\brel\s*=\s*["']?[^"'>]*\b(preload|prefetch|modulepreload|preconnect|dns-prefetch|prerender|manifest|serviceworker|import)\b[^>]*>/gi, '');
    out = out.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/gi, function (m, open, css, close) { return open + rewriteCss(css, baseUrl, prefix) + close; });
    out = out.replace(TAG_RE, function (m, name, attrs, selfClose) { return rewriteTag(name, attrs, selfClose, baseUrl, prefix); });
    const head = '<meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="kelo-final-url" content="' + escapeAttr(baseUrl) + '">';
    if (/<head\b[^>]*>/i.test(out)) return out.replace(/<head\b[^>]*>/i, function (m) { return m + head; });
    if (/<html\b[^>]*>/i.test(out)) return out.replace(/<html\b[^>]*>/i, function (m) { return m + '<head>' + head + '</head>'; });
    return '<!doctype html><html><head>' + head + '</head><body>' + out + '</body></html>';
  }

  // ---- Response safety ---------------------------------------------------------------------------------
  /** No script of any kind, no frames, no plugins, no network except images/styles/fonts (which the SW proxies too). */
  const CSP = "default-src 'none'; script-src 'none'; img-src * data:; style-src * 'unsafe-inline'; font-src * data:; form-action 'self'; base-uri 'none'; frame-src 'none'; frame-ancestors 'self'; object-src 'none'";
  function safetyHeaders(contentType, cache) {
    return { 'Content-Type': contentType, 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': cache || 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' };
  }
  /** charset from the Content-Type header, else a <meta charset> in the first KB, else utf-8. */
  function sniffCharset(contentType, bytes) {
    const h = /charset\s*=\s*["']?([\w.:-]+)/i.exec(contentType || '');
    if (h) return h[1];
    let head = ''; for (let i = 0; i < Math.min(bytes.length, 2048); i += 1) head += String.fromCharCode(bytes[i]);
    const m = /<meta[^>]+charset\s*=\s*["']?([\w.:-]+)/i.exec(head);
    return m ? m[1] : 'utf-8';
  }
  function decodeBytes(bytes, contentType) {
    try { return new TextDecoder(sniffCharset(contentType, bytes)).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
  }

  // ---- Error pages -------------------------------------------------------------------------------------
  const ERRORS = {
    no_config: ['Navegador sin configurar', 'Cierra y vuelve a abrir la ventana del navegador para reiniciar la sesión.'],
    demo_unknown_host: ['Modo demo', 'No hay servidor de reenvío conectado: solo se pueden abrir las páginas de demostración (demo.kelo.invalid). Para navegar por sitios reales hay que desplegar el reenvío (WEB_PROXY_ENABLED=1).'],
    host_not_allowed: ['Sitio no permitido', 'El servidor solo reenvía a los sitios de su lista de permitidos.'],
    host_denied: ['Sitio bloqueado', 'Este sitio está en la lista de bloqueados del servidor.'],
    private_address: ['Dirección bloqueada', 'Por seguridad no se abren direcciones internas, locales ni de metadatos.'],
    port_not_allowed: ['Puerto no permitido', 'Solo se permiten los puertos web habituales (80, 443, 8080, 8443).'],
    bad_url: ['Dirección no válida', 'Escribe una dirección http:// o https:// válida.'],
    bad_scheme: ['Dirección no válida', 'Solo se pueden abrir páginas http:// o https://.'],
    credentials_in_url: ['Dirección no válida', 'No se admiten usuario ni contraseña dentro de la dirección.'],
    unsupported_type: ['Contenido no admitido', 'El navegador integrado solo muestra páginas, imágenes y fuentes (no vídeo, audio ni descargas).'],
    too_large: ['Contenido demasiado grande', 'La página o el recurso supera el límite de tamaño del servidor.'],
    timeout: ['Tiempo de espera agotado', 'El sitio tardó demasiado en responder.'],
    dns_failed: ['No se encontró el sitio', 'No se pudo resolver el nombre del servidor.'],
    fetch_failed: ['No se pudo cargar', 'El servidor de reenvío no pudo conectar con el sitio.'],
    too_many_redirects: ['Demasiadas redirecciones', 'El sitio redirige en bucle.'],
    bad_redirect: ['Redirección no válida', 'El sitio devolvió una redirección que no se puede seguir.'],
    rate_limited: ['Demasiadas peticiones', 'Espera unos segundos y recarga.'],
    quota_exceeded: ['Cuota agotada', 'Se alcanzó el límite de datos del reenvío (cuota diaria o de sesión). Prueba más tarde.'],
    busy: ['Servidor ocupado', 'Hay demasiadas cargas en curso. Reintenta en unos segundos.'],
    invalid_token: ['Sesión caducada', 'La sesión del navegador caducó. Pulsa recargar.'],
    forbidden_origin: ['Origen no permitido', 'El servidor de la oficina no acepta peticiones desde esta página.'],
    network: ['Sin conexión con el reenvío', 'No se pudo contactar con el servidor de reenvío (¿está dormido? Render gratis tarda ~1 minuto en despertar).'],
    method_not_allowed: ['Método no admitido', 'Solo se admiten consultas (GET); los formularios se envían como búsqueda GET.'],
    same_origin_blocked: ['Recurso bloqueado', 'Una página proxificada no puede leer recursos de la propia oficina.'],
    internal: ['Error interno', 'Ocurrió un error inesperado en el reenvío.'],
  };
  function errorHtml(code, finalUrl) {
    const e = ERRORS[code] || ERRORS.internal;
    const text = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="kelo-error" content="' + text(code) + '"><meta name="kelo-final-url" content="' + text(finalUrl || '') + '">' +
      '<style>body{font:15px system-ui,sans-serif;background:#14110b;color:#f3e7c9;margin:0;display:grid;place-items:center;min-height:100vh}main{max-width:34em;padding:1.5em}h1{color:#e5b84b;font-size:1.2em}code{color:#c9a54a;word-break:break-all}</style></head><body><main role="alert"><h1>' + text(e[0]) + '</h1><p>' + text(e[1]) + '</p>' +
      (finalUrl ? '<p><code>' + text(finalUrl) + '</code></p>' : '') + '<p>Si el sitio necesita JavaScript o iniciar sesión, usa el navegador Chromium remoto (icono de la oficina).</p></main></body></html>';
  }

  // ---- Demo site (Pages has no forwarder) --------------------------------------------------------------
  const DEMO_HOSTS = ['demo.kelo.invalid', 'otro.kelo.invalid'];
  const DEMO_START = 'https://demo.kelo.invalid/';
  const page = function (title, body) { return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' + title + '</title><link rel="stylesheet" href="/estilo.css"></head><body><header><img src="/logo.svg" alt="logo demo" width="48" height="48"><b>' + title + '</b></header><main>' + body + '</main></body></html>'; };
  const escapeText = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function demoResponse(href) {
    let url; try { url = new URL(href); } catch (e) { return null; }
    if (DEMO_HOSTS.indexOf(url.hostname) === -1) return null;
    const html = function (body, status) { return { status: status || 200, type: 'text/html; charset=utf-8', body: body }; };
    if (url.hostname === 'otro.kelo.invalid') return html(page('Otro sitio de demostración', '<p id="demo-otro">Segundo host (otro.kelo.invalid): el enlace cruzó de dominio a través del proxy.</p><p><a id="back-link" href="https://demo.kelo.invalid/">Volver al sitio demo</a></p>'));
    switch (url.pathname) {
      case '/': return html(page('Sitio de demostración KELO', '<h1 id="demo-title">Modo demo del navegador KELO</h1><p>Esta página la genera el Service Worker (no hay servidor de reenvío en GitHub Pages). Pasa por el mismo reescritor, la misma CSP y el mismo sandbox que una página real.</p><ul><li><a id="link-acerca" href="/acerca">Acerca (ruta absoluta)</a></li><li><a id="link-sub" href="sub/pagina">Subpágina (ruta relativa)</a></li><li><a id="link-otro" href="https://otro.kelo.invalid/">Otro dominio</a></li><li><a id="link-xss" href="/xss">Prueba de scripts bloqueados</a></li><li><a id="link-ext" href="https://example.com/" target="_blank">Sitio real (necesita reenvío)</a></li></ul><form id="demo-form" action="/buscar"><input name="q" value="hola"><button>Buscar</button></form><img id="demo-img" src="/logo.svg" alt="" width="64" height="64">'));
      case '/acerca': return html(page('Acerca', '<p id="demo-acerca">Página «Acerca»: la ruta absoluta /acerca se reescribió al proxy.</p><p><a id="home" href="/">Inicio</a></p>'));
      case '/sub/pagina': return html(page('Subpágina', '<p id="demo-sub">Subpágina: el enlace relativo se resolvió contra su dirección real.</p><p><a id="up" href="../">Subir a inicio (../)</a> · <a id="sibling" href="./otra">Hermana (./otra)</a></p>'));
      case '/sub/otra': return html(page('Hermana', '<p id="demo-sibling">Página hermana.</p>'));
      case '/buscar': return html(page('Resultados', '<p id="demo-query">Consulta recibida: «' + escapeText(url.searchParams.get('q') || '') + '»</p>'));
      case '/xss': return html('<!doctype html><html><head><title>Scripts bloqueados</title><meta http-equiv="refresh" content="0;url=https://evil.example/"><script>window.parent.__kelo_xss=1;document.title="PWNED"<\/script></head><body onload="window.parent.__kelo_xss=2"><h1 id="xss-title">Prueba de scripts bloqueados</h1><img src="/x.png" onerror="window.parent.__kelo_xss=3"><a id="js-link" href="javascript:window.parent.__kelo_xss=4">javascript: link</a><svg onload="window.parent.__kelo_xss=5"><circle r="3"/></svg><iframe id="xss-frame" src="https://evil.example/"></iframe><p id="xss-text">Si ves este texto, la página se mostró sin ejecutar nada.</p></body></html>');
      case '/estilo.css': return { status: 200, type: 'text/css; charset=utf-8', body: 'body{font:16px system-ui,sans-serif;background:#14110b url("/fondo.svg");color:#f3e7c9;margin:0}header{display:flex;gap:12px;align-items:center;padding:10px 16px;background:#2a2113;border-bottom:2px solid #c9a54a;color:#e5b84b}main{padding:16px}a{color:#e5b84b}input,button{font:inherit}#demo-title{color:#e5b84b}' };
      case '/fondo.svg': return { status: 200, type: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#14110b"/><circle cx="1" cy="1" r="1" fill="#2a2113"/></svg>' };
      case '/logo.svg': return { status: 200, type: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#c9a54a"/><text x="24" y="31" font-size="22" text-anchor="middle" fill="#14110b" font-family="sans-serif">K</text></svg>' };
      default: return html(page('No encontrada', '<p id="demo-404">Esta ruta no existe en el sitio de demostración.</p>'), 404);
    }
  }

  return { b64urlEncode, b64urlDecode, normalizeTarget, proxyUrl, targetFromProxyUrl, rewriteUrl, rewriteSrcset, rewriteCss, rewriteHtml, decodeEntities, CSP, safetyHeaders, sniffCharset, decodeBytes, ERRORS, errorHtml, DEMO_HOSTS, DEMO_START, demoResponse };
});
