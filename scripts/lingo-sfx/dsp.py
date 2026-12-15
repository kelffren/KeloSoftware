# KELO SFX · utilidades DSP (numpy/scipy). Todo el procesado es offline y reproducible.
import numpy as np, os, glob
from scipy import signal
from lib import SR, SRC, load, notes_from, midi, autocorr_f0, f0

RNG = np.random.default_rng(20261214)

def tr(x, a, b):               # recorte en segundos
    return x[int(a*SR):int(b*SR)]
def fade(x, i=0.003, o=0.02):
    x = x.copy(); n = len(x)
    ni, no = min(n, int(i*SR)), min(n, int(o*SR))
    if ni: x[:ni] *= np.linspace(0, 1, ni)
    if no: x[-no:] *= np.linspace(1, 0, no)
    return x
def db(g): return 10 ** (g/20)
def rs(x, ratio):              # cambio de tono por remuestreo (ratio>1 = más agudo y más corto)
    n = int(len(x)/ratio); return np.interp(np.arange(n)*ratio, np.arange(len(x)), x)
def semis(x, s): return rs(x, 2 ** (s/12))
def glide(x, s0, s1):          # barrido de tono de s0 a s1 semitonos a lo largo de la muestra
    n = len(x); rate = 2 ** (np.linspace(s0, s1, n)/12); pos = np.cumsum(rate); pos = pos[pos < n-1]
    return np.interp(pos, np.arange(n), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def shelf(x, f, gain_db, hi=True):   # EQ de estante simple: mezcla del paso filtrado
    y = hp(x, f, 1) if hi else lp(x, f, 1); return x + (db(gain_db)-1) * y
def sweep(x, f0_, f1_, kind='low', blocks=48, q=2):
    out = np.zeros_like(x); n = len(x); b = n//blocks + 1; zi = None
    fs = np.geomspace(f0_, f1_, blocks)
    for i in range(blocks):
        sos = signal.butter(q, min(fs[i], SR*0.45), kind, fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        seg = x[i*b:(i+1)*b]
        if len(seg) == 0: break
        out[i*b:i*b+len(seg)], zi = signal.sosfilt(sos, seg, zi=zi)
    return out
def comp(x, thr=-18, ratio=3.0, att=0.004, rel=0.08, makeup=0):
    e = np.abs(x); a = np.exp(-1/(att*SR)); r = np.exp(-1/(rel*SR)); lv = np.zeros_like(e); c = 0
    for i in range(len(e)):
        c = a*c + (1-a)*e[i] if e[i] > c else r*c + (1-r)*e[i]; lv[i] = c
    ldb = 20*np.log10(lv+1e-9); gr = np.where(ldb > thr, (thr + (ldb-thr)/ratio) - ldb, 0)
    return x * db(gr) * db(makeup)
def ir(rt60=0.5, pre=0.008, damp=6000, seed=1, ch=2):
    r = np.random.default_rng(seed); n = int((rt60*1.1+pre)*SR); t = np.arange(n)/SR
    outs = []
    for c in range(ch):
        h = r.standard_normal(n) * np.exp(-6.9*np.maximum(t-pre, 0)/rt60); h[t < pre] = 0
        h = lp(h, damp, 1); h[:int(pre*SR)+1] *= 0.0; outs.append(h)
    outs = np.array(outs); return outs/np.sqrt(np.sum(outs[0]**2)+1e-9)
def reverb(x, wet=0.18, rt60=0.45, damp=5500, seed=1):
    """x mono -> estéreo (2, n). Reverb corta por convolución con IR de ruido decayente."""
    h = ir(rt60, damp=damp, seed=seed, ch=2)
    L = signal.fftconvolve(x, h[0])[:len(x)+len(h[0])]; R = signal.fftconvolve(x, h[1])[:len(x)+len(h[1])]
    n = len(L); xd = np.pad(x, (0, n-len(x)))
    return np.array([xd + wet*L*0.9, xd + wet*R*0.9])

class Mix:
    def __init__(self, dur=3.0): self.buf = np.zeros(int(dur*SR))
    def add(self, x, t=0.0, gain=0.0, pan=None):
        a = int(t*SR); b = a+len(x)
        if b > len(self.buf): self.buf = np.pad(self.buf, (0, b-len(self.buf)))
        self.buf[a:b] += x * db(gain)
        return self
    def out(self): 
        nz = np.nonzero(np.abs(self.buf) > 1e-5)[0]
        return self.buf[:nz[-1]+1] if len(nz) else self.buf

# ---------- biblioteca de instrumentos (muestras reales de Kenney) ----------
class Inst:
    def __init__(self, name, notes): self.name = name; self.n = notes
    def note(self, m, dur=0.5, maxshift=6):
        """Devuelve la muestra afinada a la nota MIDI m (la nota más cercana, remuestreada)."""
        best = min(self.n, key=lambda k: abs(k['m']-m)); s = m - best['m']
        y = semis(best['seg'], s); y = y[:int(dur*SR)]
        return fade(y, 0.002, min(0.12, dur*0.5))
def build_inst(group, tag, tail=0.6):
    notes = []
    for f in sorted(glob.glob(os.path.join(SRC, 'music-jingles/Audio', group, '*.ogg'))):
        for r in notes_from(f, tail):
            if r['ca'] > 0.8 and abs(midi(r['fa'])-midi(r['fh'])) < 0.6:
                r['m'] = float(midi(r['fa'])); notes.append(r)
    return Inst(tag, notes)
def wav(name, tag='Audio'):
    return load(os.path.join(name))
