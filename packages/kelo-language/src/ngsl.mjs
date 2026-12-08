/**
 * Importador del NGSL-Spoken 1.2.
 *
 * Qué hace: lee el CSV oficial y produce entradas con Lemma, Rank, SFI y U.
 * Por qué existe: la frecuencia tiene que salir del archivo, nunca de la memoria del programador.
 * Entrada: texto CSV. Salida: informe + entradas. No escribe red ni inventa cifras.
 * Si una fila no trae números, se conserva cruda y sus estadísticas quedan en null.
 */
import { readFileSync } from 'node:fs';

const CSV_URL = new URL('../data/ngsl/NGSL-Spoken_12_stats.csv', import.meta.url);
const JSON_URL = new URL('../data/ngsl/ngsl-spoken.json', import.meta.url);

/** Parte un CSV sencillo (este archivo no usa comillas). */
function parseCsv(text) {
  return text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(line => line.split(','));
}

/**
 * Importa el CSV oficial. Falla si no hay 721 filas de datos o si un lema se repite.
 * @param {string} csv
 */
export function importNgslCsv(csv) {
  const rows = parseCsv(csv);
  const header = rows[0];
  if (!header || header.join(',') !== 'Lemma,Rank,SFI,U') {
    throw new Error('Cabecera NGSL inesperada: ' + (header || []).join(','));
  }
  const data = rows.slice(1);
  if (data.length !== 721) throw new Error('Se esperaban 721 filas y hay ' + data.length);
  const ranked = [];
  const defects = [];
  const seen = new Set();
  for (const row of data) {
    if (row.length !== 4) throw new Error('Fila con ' + row.length + ' columnas: ' + row.join(','));
    const [lemma, rank, sfi, u] = row;
    if (!lemma) throw new Error('Lema vacío');
    if (seen.has(lemma)) throw new Error('Lema duplicado: ' + lemma);
    seen.add(lemma);
    if (rank === '#N/A' || sfi === '#N/A' || u === '#N/A') {
      defects.push({
        lemma: null,
        rawLemma: lemma,
        rank: null,
        sfi: null,
        u: null,
        statistics: 'missing',
        sourceDefect: 'unparseable-statistics',
        suspectedLemma: lemma === 'TRUE' ? 'true' : null,
        note: 'El CSV oficial trae esta fila sin números. No se rellenan Rank, SFI ni U. Si rawLemma es TRUE, Excel suele convertir la palabra true en booleano; eso no se da por verificado.',
      });
      continue;
    }
    const rankN = Number(rank);
    const sfiN = Number(sfi);
    const uN = Number(u);
    if (!Number.isInteger(rankN) || !Number.isFinite(sfiN) || !Number.isFinite(uN)) {
      throw new Error('Estadística no numérica en ' + lemma);
    }
    ranked.push({ lemma, rank: rankN, sfi: sfiN, u: uN, statistics: 'original' });
  }
  ranked.sort((a, b) => a.rank - b.rank);
  const ranks = new Set(ranked.map(e => e.rank));
  const missingRanks = [];
  for (let i = 1; i <= 721; i++) if (!ranks.has(i)) missingRanks.push(i);
  return {
    schema: 'kule/ngsl-spoken@1',
    sourceFile: 'NGSL-Spoken_12_stats.csv',
    sourceUrl: 'https://www.newgeneralservicelist.com/s/NGSL-Spoken_12_stats.csv',
    license: 'CC BY-SA 4.0',
    attribution: 'New General Service List-Spoken by Browne, C. and Culligan, B.',
    dataRows: data.length,
    withStatistics: ranked.length,
    defects: defects.length,
    missingRanks,
    entries: ranked.concat(defects),
  };
}

let cache;
/** Carga el JSON derivado ya compilado. No recalcula ni inventa rangos. */
export function loadNgsl() {
  if (!cache) cache = JSON.parse(readFileSync(JSON_URL, 'utf8'));
  return cache;
}

/** Rank oficial, o null si el lema no está o su fila vino rota. */
export function frequencyRank(lemma) {
  const key = String(lemma || '').toLowerCase();
  const hit = loadNgsl().entries.find(e => e.lemma && e.lemma.toLowerCase() === key && e.statistics === 'original');
  return hit ? hit.rank : null;
}

export function originalCsvBytes() {
  return readFileSync(CSV_URL);
}
