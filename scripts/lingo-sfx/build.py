#!/usr/bin/env python3
# KELO SFX · render + masterización + codificación. Uso: python3 build.py [salida] [evento ...]
import sys, os, json, subprocess, tempfile, numpy as np, soundfile as sf, pyloudnorm as pyln
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *
import design
from design import EVENTS, USED, run

OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/kelo-wt/lingo-sfx/site/lingo/assets/sfx'
ONLY = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
TARGET = {'ui': (-19.0, -7.0), 'fb': (-16.0, -3.0), 'jg': (-14.0, -1.5)}   # (LUFS objetivo, tope de pico dBFS)
MAXDUR = {'ui': 0.7, 'fb': 1.7, 'jg': 3.3}
BR = {'ui': 40, 'fb': 56, 'jg': 80}
meter = pyln.Meter(SR)

def master(y, cat):
    y = np.array([hp(c, 45, 2) for c in y])
    y = np.array([comp(c, -20, 2.5, 0.003, 0.06, 1.0) for c in y]) if cat != 'ui' else y
    n = min(y.shape[1], int(MAXDUR[cat]*SR)); y = y[:, :n]
    env = np.abs(y).max(0); idx = np.nonzero(env > 10**(-52/20)*env.max())[0]
    y = y[:, :idx[-1]+1]; y = np.array([fade(c, 0.001, 0.04 if cat == 'ui' else 0.22) for c in y])
    pad = np.pad(y, ((0, 0), (0, max(0, SR - y.shape[1]))))          # medir con >= 1 s (ventanas de 400 ms)
    lufs = meter.integrated_loudness(pad.T)
    g = TARGET[cat][0] - lufs if np.isfinite(lufs) else 0
    pk = np.abs(y).max()*db(g); cap = db(TARGET[cat][1])
    if pk > cap: g -= 20*np.log10(pk/cap)
    y = y*db(g)
    up = signal.resample_poly(y, 4, 1, axis=1); tp = np.abs(up).max()
    if tp > db(-1.0): y = y*(db(-1.0)/tp)                              # tope -1 dBTP
    return y, meter.integrated_loudness(np.pad(y, ((0, 0), (0, max(0, SR - y.shape[1])))).T), 20*np.log10(np.abs(signal.resample_poly(y, 4, 1, axis=1)).max())

def enc(wavp, base, ch, cat):
    br = BR[cat] * (1.6 if ch == 2 else 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wavp, '-c:a', 'libopus', '-b:a', f'{int(br)}k', '-vbr', 'on', '-application', 'audio', base + '.ogg'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wavp, '-c:a', 'aac', '-b:a', f'{int(br*1.5)}k', '-movflags', '+faststart', base + '.m4a'], check=True)

man = {}; wavs = {}
names = ONLY or list(EVENTS)
tmp = tempfile.mkdtemp()
for name in names:
    y = run(name); cat = EVENTS[name][1]
    y, lufs, tp = master(y, cat); ch = y.shape[0]
    wp = os.path.join(tmp, name + '.wav'); sf.write(wp, y.T, SR, subtype='PCM_16'); wavs[name] = wp
    base = os.path.join(OUT, name); enc(wp, base, ch, cat)
    man[name] = dict(cat=cat, dur=round(y.shape[1]/SR, 3), ch=ch, lufs=round(float(lufs), 1), tp=round(float(tp), 1),
                     ogg=name + '.ogg', m4a=name + '.m4a', bytes_ogg=os.path.getsize(base + '.ogg'), bytes_m4a=os.path.getsize(base + '.m4a'),
                     sources=sorted(USED.get(name, [])))
    print(f"{name:15s} {cat} {man[name]['dur']:.2f}s {ch}ch {lufs:6.1f} LUFS {tp:5.1f} dBTP ogg {man[name]['bytes_ogg']:6d} m4a {man[name]['bytes_m4a']:6d}", flush=True)
if not ONLY:
    json.dump({'version': 1, 'tonic': 'C major', 'events': man}, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, ensure_ascii=False)
    json.dump(wavs, open(os.path.join(tmp, 'wavs.json'), 'w')); open('/tmp/sfx-wavdir', 'w').write(tmp)
