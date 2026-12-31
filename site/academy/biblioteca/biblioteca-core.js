/* KELO Academy · Biblioteca — núcleo compartido (estantería + lector)
 *
 * Qué es: catálogo real de libros y persistencia local de lectura.
 * Lo usan index.html (estantería) y lector.html (lector interno).
 *
 * Datos verificados contra los PDF publicados en main (2026-12-18):
 * páginas reales contadas del propio PDF y portadas .webp comparadas
 * píxel a píxel contra la página 1 de cada PDF (son las originales).
 *
 * Persistencia (claves ADITIVAS, no tocan kelo-library-books/queue):
 *   kelo-library-progress   { [bookId]: {page, total, updatedAt} }
 *   kelo-library-bookmarks  { [bookId]: [page, ...] }  (ordenadas, sin duplicados)
 *   kelo-library-favorites  [ bookId, ... ]
 *   kelo-library-theme      'claro' | 'sepia' | 'oscuro' (preferencia del lector)
 * Todo vive en localStorage del dispositivo: es honesto decir que la
 * sincronización entre dispositivos aún no existe (Oleada 1).
 */
(function () {
  'use strict';

  var PDF_BASE = 'https://raw.githubusercontent.com/kelffren/KeloSoftware/main/libros/';

  var BOOKS = [
    {
      id: 'codigo', slug: 'el-codigo-del-ingles', num: 'Libro 01',
      title: 'El código del inglés', img: 'portada-codigo.webp',
      benefit: 'Deja de memorizar oraciones. Aprende a construirlas: 100 piezas que se repiten en todo el inglés.',
      pages: 100, file: 'libro-01-el-codigo-del-ingles-telefono.pdf', keyword: '100', recommended: true,
      stats: [['100', 'estructuras'], ['1.000', 'oraciones'], ['100', 'páginas']]
    },
    {
      id: 'mapa', slug: 'el-mapa-completo', num: 'Libro 10',
      title: 'El mapa completo del inglés', img: 'portada-mapa.webp',
      benefit: 'Todo lo que necesitas estudiar para comenzar a hablar, en el orden correcto. Sin perder tiempo.',
      pages: 116, file: 'libro-10-el-mapa-completo-del-ingles-telefono.pdf', keyword: 'MAPA', recommended: false,
      stats: [['8', 'etapas'], ['300', 'preguntas'], ['116', 'páginas']]
    },
    {
      id: 'escucha', slug: 'el-secreto-del-ingles-rapido', num: 'Libro 03',
      title: 'El secreto del inglés rápido', img: 'portada-escucha.webp',
      benefit: 'Entiende a los estadounidenses cuando hablan, no solo cuando lees.',
      pages: 45, file: 'libro-03-el-secreto-del-ingles-rapido-telefono.pdf', keyword: 'ESCUCHA', recommended: false,
      stats: [['50', 'expresiones'], ['14', 'días de oído'], ['45', 'páginas']]
    },
    {
      id: 'trabajo', slug: 'ingles-para-conseguir-trabajo', num: 'Libro 04',
      title: 'Inglés para conseguir trabajo', img: 'portada-trabajo.webp',
      benefit: 'Las 592 frases exactas de la entrevista y del primer día, nivel A2: consigue el trabajo y no lo pierdas en la primera semana.',
      pages: 64, file: 'libro-04-ingles-para-conseguir-trabajo-telefono.pdf', keyword: 'TRABAJO', recommended: false,
      stats: [['592', 'frases'], ['12', 'oficios'], ['64', 'páginas']]
    }
  ];

  function bookById(id) {
    for (var i = 0; i < BOOKS.length; i++) if (BOOKS[i].id === id) return BOOKS[i];
    return null;
  }
  function pdfUrl(book) { return PDF_BASE + book.file; }

  /* ---------- almacenamiento seguro (nunca rompe la página) ---------- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return (val === null || val === undefined) ? fallback : val;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  /* ---------- progreso de lectura ---------- */
  function getProgress(bookId) {
    var all = readJSON('kelo-library-progress', {});
    var p = all[bookId];
    if (!p || typeof p.page !== 'number') return null;
    return p;
  }
  function setProgress(bookId, page, total) {
    var all = readJSON('kelo-library-progress', {});
    all[bookId] = { page: page, total: total, updatedAt: new Date().toISOString() };
    writeJSON('kelo-library-progress', all);
  }

  /* ---------- marcadores ---------- */
  function getBookmarks(bookId) {
    var all = readJSON('kelo-library-bookmarks', {});
    var list = all[bookId];
    return Array.isArray(list) ? list.slice() : [];
  }
  function toggleBookmark(bookId, page) {
    var all = readJSON('kelo-library-bookmarks', {});
    var list = Array.isArray(all[bookId]) ? all[bookId].slice() : [];
    var i = list.indexOf(page);
    if (i >= 0) list.splice(i, 1); else { list.push(page); list.sort(function (a, b) { return a - b; }); }
    all[bookId] = list;
    writeJSON('kelo-library-bookmarks', all);
    return list;
  }

  /* ---------- favoritos ---------- */
  function getFavorites() {
    var fav = readJSON('kelo-library-favorites', []);
    return Array.isArray(fav) ? fav : [];
  }
  function isFavorite(bookId) { return getFavorites().indexOf(bookId) >= 0; }
  function toggleFavorite(bookId) {
    var fav = getFavorites();
    var i = fav.indexOf(bookId);
    if (i >= 0) fav.splice(i, 1); else fav.push(bookId);
    writeJSON('kelo-library-favorites', fav);
    return fav;
  }

  /* ---------- tema del lector ---------- */
  function getTheme() {
    var t = null;
    try { t = localStorage.getItem('kelo-library-theme'); } catch (e) {}
    return (t === 'sepia' || t === 'oscuro') ? t : 'claro';
  }
  function setTheme(t) {
    try { localStorage.setItem('kelo-library-theme', t); } catch (e) {}
  }

  window.KELO_LIB = {
    BOOKS: BOOKS,
    bookById: bookById,
    pdfUrl: pdfUrl,
    getProgress: getProgress,
    setProgress: setProgress,
    getBookmarks: getBookmarks,
    toggleBookmark: toggleBookmark,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    getTheme: getTheme,
    setTheme: setTheme
  };
})();
