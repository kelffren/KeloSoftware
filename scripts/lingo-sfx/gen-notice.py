#!/usr/bin/env python3
# Genera la sección v9 de NOTICE.md y la tabla evento->archivo->fuentes->tamaño a partir de manifest.json y sounds.mjs.
import sys, json, re, os, collections
D = sys.argv[1]; SOUNDS = sys.argv[2]
man = json.load(open(os.path.join(D, 'manifest.json')))['events']
src = open(SOUNDS).read()
tbl = re.search(r'export const SFX_FILES = \{(.*?)\n\};', src, re.S).group(1)
ev = {}
for m in re.finditer(r"(\w+): \[([^\]]*)\]", tbl): ev[m.group(1)] = re.findall(r"'([^']+)'", m.group(2))
URL = {'interface-sounds': 'https://kenney.nl/assets/interface-sounds', 'ui-audio': 'https://kenney.nl/assets/ui-audio', 'impact-sounds': 'https://kenney.nl/assets/impact-sounds',
       'casino-audio': 'https://kenney.nl/assets/casino-audio', 'music-jingles': 'https://kenney.nl/assets/music-jingles'}
def srcs(f):
    by = collections.OrderedDict()
    for s in man[f]['sources']:
        if '/' in s and s.endswith('.ogg'): p, n = s.split('/', 1); by.setdefault(p, []).append(n[:-4])
        else: by.setdefault('music-jingles', []).append('notas de ' + s.split('/')[1].split(' (')[0].replace('Pizzicato jingles', 'PIZZI').replace('Steel jingles', 'STEEL'))
    return '; '.join(f"{p}: {', '.join(sorted(set(v)))}" for p, v in by.items())
rows = ['| Evento (API de sounds.mjs) | Archivo(s) | Muestras de origen (pack: archivos) | Licencia | .ogg / .m4a |', '|---|---|---|---|---|']
for e, fl in ev.items():
    for i, f in enumerate(fl):
        m = man[f]; rows.append(f"| {e}{' #'+str(i) if len(fl) > 1 else ''} | {f} | {srcs(f)} | CC0 | {m['bytes_ogg']/1024:.1f} / {m['bytes_m4a']/1024:.1f} KB |")
open('/workspace/kelo-shared/sfx-table.md', 'w').write('\n'.join(rows) + '\n')
lic = [f"- **{k}** — {u} — Kenney (www.kenney.nl), licencia **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/; texto en el License.txt del zip; el crédito a Kenney es opcional y se da igualmente)." for k, u in URL.items()]
notice = f"""

## v9 · Pack profesional de efectos de sonido (2026-12-14)

Cada evento de KeloLingo reproduce un archivo de `assets/sfx/` (.ogg Opus + .m4a AAC como respaldo para Safari). Cada archivo es una mezcla de 2–4 capas de **muestras reales** (tambor de acero, cuerdas pizzicato, campanas, vidrio, fichas, madera, golpes suaves) afinadas a **Do mayor**, con EQ, compresión, reverb corta, fades y normalización de volumen (jingles ≈ -14 LUFS, tope -1.5 dBTP; UI breve con tope de pico, ver `manifest.json`). Si un archivo no carga, la app cae al sintetizador "KELO Chime" (v6), que sigue en `sounds.mjs`.

**Fuentes (solo CC0, sin atribución obligatoria; se registran por buena práctica):**

{chr(10).join(lic)}
- Descargado pero **no usado**: Kenney *Digital Audio* (CC0, https://kenney.nl/assets/digital-audio).
- **No se usó** ElevenLabs (plan gratis sin uso comercial), ni Sonniss, ni freesound, ni ningún audio de Duolingo u otras marcas.

**Procesado (scripts reproducibles en `scripts/lingo-sfx/`):** numpy/scipy (remuestreo para afinar, filtros Butterworth, compresor, reverb por convolución con respuesta propia), pyloudnorm (BS.1770), ffmpeg (libopus, aac). Es obra derivada de material CC0; el resultado es propiedad de KELO.

| Evento (API de sounds.mjs) | Archivo(s) | Muestras de origen (pack: archivos) | Licencia | .ogg / .m4a |
|---|---|---|---|---|
""" + '\n'.join(rows[2:]) + "\n"
open('/workspace/kelo-shared/sfx-notice-section.md', 'w').write(notice)
print(len(rows) - 2, 'filas')
