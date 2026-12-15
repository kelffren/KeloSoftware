# KELO SFX · diseño de cada evento (capas de muestras reales CC0 de Kenney, afinadas a Do mayor).
# Tónica Do: C4=60. Escala pentatónica/mayor. Cada evento = 2-4 capas + procesado (EQ, compresión, reverb corta).
import numpy as np, os
from dsp import *

USED = {}          # evento -> lista de muestras origen (para NOTICE.md)
_cur = [None]
PACKS = {'ui': 'ui-audio', 'if': 'interface-sounds', 'dg': 'digital-audio', 'im': 'impact-sounds', 'ca': 'casino-audio', 'mj': 'music-jingles'}
def K(pack, name):
    d = PACKS[pack]; p = os.path.join(SRC, d, 'Audio', name + '.ogg')
    USED.setdefault(_cur[0], set()).add(f'{d}/{name}.ogg'); return load(p)

STEEL = build_inst('Steel jingles', 'steel', 0.6)     # tambor de acero (notas recortadas de los jingles STEEL)
PIZZI = build_inst('Pizzicato jingles', 'pizzi', 0.5) # cuerdas pizzicato
for inst, g in ((STEEL, 'Steel jingles'), (PIZZI, 'Pizzicato jingles')):
    pass
def _use_inst(ev, inst):
    USED.setdefault(ev, set()).add('music-jingles/' + ('Steel' if inst is STEEL else 'Pizzicato') + ' jingles (notas recortadas)')

C4, D4, E4, F4, G4, A4, B4 = 60, 62, 64, 65, 67, 69, 71
def N(m): return m          # alias legible
def st(ev, m, dur=0.4, g=0.0):
    _use_inst(ev, STEEL); return STEEL.note(m, dur) * db(g)
def pz(ev, m, dur=0.4, g=0.0):
    _use_inst(ev, PIZZI); return PIZZI.note(m, dur) * db(g)
def whoosh(ev, kind='up', dur=0.4, src=('ca', 'card-fan-1'), lo=400, hi_=6000):
    x = K(*src); x = x[:int(dur*SR)] if len(x) > dur*SR else np.pad(x, (0, int(dur*SR)-len(x)))
    x = sweep(x, lo, hi_, 'low') if kind == 'up' else sweep(x, hi_, lo, 'low')
    n = len(x); env = np.hanning(n*2)[:n] if kind == 'up' else np.hanning(n*2)[n:]
    return x * env * 3
def thud(ev, name='impactSoft_medium_000', cutoff=500, pitch=0, dur=0.25):
    x = lp(K('im', name), cutoff) ; x = semis(x, pitch) if pitch else x
    return fade(x[:int(dur*SR)], 0.001, 0.05)
def clk(ev, name='click1', cutoff=None):
    x = K('ui', name); return lp(x, cutoff) if cutoff else x
def finalize(x, wet=0.12, rt=0.35, seed=1, stereo=False):
    x = np.asarray(x)
    y = reverb(x, wet, rt, seed=seed) if wet > 0 else np.array([x, x])
    return y if stereo else y.mean(0, keepdims=True)

EVENTS = {}      # nombre -> (func, categoría, estéreo)
def ev(name, cat='fb', stereo=False):
    def deco(fn): EVENTS[name] = (fn, cat, stereo); return fn
    return deco
def run(name):
    fn, cat, stereo = EVENTS[name]; _cur[0] = name; x = fn()
    if EVENTS[name][1] == 'jg': x = (x[0], max(x[1], 0.32), max(x[2], 1.4))
    return finalize(x[0], x[1], x[2], stereo=stereo)

# ---------------- UI mínima (categoría 'ui') ----------------
@ev('press', 'ui')
def _():
    m = Mix(.2); m.add(thud('press', 'impactSoft_medium_001', 600, 3, .09), 0, -2); m.add(hp(clk('press', 'click2'), 600), 0, -5); return m.out(), 0.05, 0.12
@ev('release', 'ui')
def _():
    m = Mix(.2); m.add(hp(clk('release', 'mouserelease1'), 900), 0, -3); m.add(st('release', 88, .08), 0.005, -16); return m.out(), 0.06, 0.15
@ev('tap', 'ui')
def _():
    m = Mix(.3); m.add(pz('tap', 79, .18), 0, -2); m.add(hp(clk('tap', 'click3'), 1500), 0, -9); return m.out(), 0.08, 0.18
@ev('select', 'ui')
def _():
    m = Mix(.4); m.add(st('select', 76, .3), 0, -3); m.add(pz('select', 64, .15), 0, -6); m.add(hp(clk('select', 'click4'), 2000), 0, -11); return m.out(), 0.12, 0.25
@ev('deselect', 'ui')
def _():
    m = Mix(.3); m.add(glide(pz('deselect', 76, .2), 0, -3), 0, -3); m.add(hp(clk('deselect', 'click1'), 1800), 0, -12); return m.out(), 0.08, 0.2
@ev('tokenPlace', 'ui')
def _():
    m = Mix(.4); m.add(lp(K('if', 'drop_002'), 4500), 0, -3); m.add(pz('tokenPlace', 74, .16), 0.01, -4); m.add(st('tokenPlace', 86, .14), 0.06, -10); return m.out(), 0.1, 0.2
@ev('tokenRemove', 'ui')
def _():
    m = Mix(.4); m.add(pz('tokenRemove', 79, .14), 0, -4); m.add(glide(lp(K('if', 'drop_004'), 3500), 3, -2), 0.03, -4); return m.out(), 0.1, 0.2
@ev('clickNav', 'ui')
def _():
    m = Mix(.3); m.add(pz('clickNav', 81, .15), 0, -3); m.add(hp(clk('clickNav', 'click5'), 2200), 0, -9); return m.out(), 0.08, 0.18
@ev('tab', 'ui')
def _():
    m = Mix(.4); m.add(whoosh('tab', 'up', .18, ('ca', 'card-slide-2'), 700, 5000), 0, -9); m.add(st('tab', 79, .2), 0.06, -6); return m.out(), 0.1, 0.2
@ev('modalOpen', 'ui')
def _():
    m = Mix(.6); m.add(whoosh('modalOpen', 'up', .28, ('ca', 'card-fan-2'), 500, 7000), 0, -9); m.add(st('modalOpen', 72, .3), 0.1, -7); m.add(st('modalOpen', 79, .35), 0.17, -7); return m.out(), 0.16, 0.3
@ev('modalClose', 'ui')
def _():
    m = Mix(.6); m.add(st('modalClose', 79, .2), 0, -7); m.add(st('modalClose', 72, .3), 0.07, -7); m.add(whoosh('modalClose', 'down', .24, ('ca', 'card-fan-2'), 500, 6000), 0.05, -11); return m.out(), 0.14, 0.28
@ev('pop', 'ui')
def _():
    m = Mix(.3); m.add(glide(lp(K('if', 'bong_001'), 6000), -4, 6), 0, -3); m.add(hp(clk('pop', 'click2'), 3000), 0.03, -10); return m.out(), 0.1, 0.2
@ev('locked', 'ui')
def _():
    m = Mix(.5); m.add(thud('locked', 'impactWood_light_001', 900, -2, .2), 0, -1); m.add(pz('locked', 52, .25), 0.0, -4); m.add(lp(K('if', 'close_003'), 2500), 0.02, -10); return m.out(), 0.12, 0.25
@ev('xp', 'ui')
def _():
    m = Mix(.3); m.add(st('xp', 84, .16), 0, -2); m.add(st('xp', 96, .1), 0.0, -10); m.add(hp(clk('xp', 'click3'), 3000), 0, -10); return m.out(), 0.1, 0.18

# ---------------- retroalimentación (categoría 'fb') ----------------
@ev('check', 'fb')
def _():
    m = Mix(.5); m.add(glide(pz('check', 67, .3), -2, 3), 0, -3); m.add(whoosh('check', 'up', .22, ('ca', 'card-slide-4'), 600, 4000), 0, -12); m.add(hp(clk('check', 'click3'), 1800), 0, -10); return m.out(), 0.14, 0.3
@ev('matchOk', 'fb')
def _():
    m = Mix(.8); m.add(st('matchOk', 84, .35), 0, -3); m.add(st('matchOk', 88, .45), 0.07, -4); m.add(hp(semis(K('if', 'glass_002'), 5), 3000), 0.07, -9); return m.out(), 0.2, 0.45
CORRECT = [(67, 72, 76), (72, 76, 79), (76, 79, 84), (79, 84, 88), (84, 88, 91)]
for i, tri in enumerate(CORRECT):
    def mk(i=i, tri=tri):
        def f():
            nm = f'correct_{i}'; m = Mix(1.0)
            for k, n in enumerate(tri):
                m.add(st(nm, n, .5 if k == 2 else .22), k*0.062, -3 + 0.7*k)
                if k < 2: m.add(pz(nm, n-12 if i < 3 else n-7, .12), k*0.062, -11)
            m.add(hp(semis(K('if', 'glass_00%d' % (1 + i % 3)), 3 + i), 3000), 0.12, -10 + i*0.5)
            if i >= 3: m.add(hp(semis(K('ca', 'chips-handle-%d' % (1 + i-2)), 6), 2500), 0.1, -14)
            m.add(whoosh(nm, 'up', .16, ('ca', 'card-slide-1'), 800, 6000), 0, -16)
            return m.out(), 0.15 + 0.01*i, 0.4
        return f
    EVENTS[f'correct_{i}'] = (mk(), 'fb', False)
@ev('wrong', 'fb')
def _():
    m = Mix(.8); m.add(thud('wrong', 'impactSoft_medium_002', 700, -2, .25), 0, -2); m.add(lp(st('wrong', 64, .32), 2500), 0.03, -5); m.add(lp(st('wrong', 59, .45), 2200), 0.17, -5); return m.out(), 0.14, 0.3
@ev('heartLost', 'fb')
def _():
    m = Mix(1.2); m.add(hp(semis(K('im', 'impactGlass_light_001'), -5), 800), 0, -3); m.add(glide(lp(st('heartLost', 72, .5), 3500), 0, -9), 0.02, -5)
    m.add(thud('heartLost', 'impactSoft_heavy_000', 250, -3, .25), 0.32, -1); m.add(thud('heartLost', 'impactSoft_heavy_001', 250, -3, .25), 0.5, -4); return m.out(), 0.18, 0.4
@ev('noHearts', 'fb')
def _():
    m = Mix(1.6)
    for k, n in enumerate((67, 64, 60)): m.add(lp(pz('noHearts', n, .5), 3000), k*0.22, -3); m.add(lp(st('noHearts', n-12, .6), 1800), k*0.22, -9)
    m.add(thud('noHearts', 'impactSoft_heavy_002', 300, -4, .4), 0.66, -2); return m.out(), 0.25, 0.6
@ev('streak', 'fb')
def _():
    m = Mix(1.2); m.add(whoosh('streak', 'up', .45, ('ca', 'card-fan-1'), 400, 9000), 0, -6)
    for k, n in enumerate((84, 88, 91, 96)): m.add(st('streak', n, .4 if k == 3 else .2), 0.17 + k*0.06, -4 + k*0.4)
    m.add(hp(semis(K('if', 'glass_003'), 6), 3500), 0.4, -9); return m.out(), 0.2, 0.5
@ev('star_1', 'fb')
def _():
    m = Mix(1.2); m.add(st('star_1', 84, .6), 0, -3); m.add(semis(K('im', 'impactBell_heavy_002'), 9)[:int(.7*SR)], 0, -12); m.add(thud('star_1', 'impactSoft_medium_000', 400, 2, .15), 0, -6); m.add(hp(semis(K('if', 'glass_004'), 5), 3500), 0.05, -12); return m.out(), 0.2, 0.5
@ev('star_2', 'fb')
def _():
    m = Mix(1.2); m.add(st('star_2', 88, .6), 0, -3); m.add(semis(K('im', 'impactBell_heavy_002'), 13)[:int(.7*SR)], 0, -12); m.add(thud('star_2', 'impactSoft_medium_000', 400, 2, .15), 0, -6); m.add(hp(semis(K('if', 'glass_004'), 8), 3500), 0.05, -11); return m.out(), 0.2, 0.5
@ev('star_3', 'fb')
def _():
    m = Mix(1.4); m.add(st('star_3', 91, .8), 0, -3); m.add(st('star_3', 79, .6), 0, -9); m.add(semis(K('im', 'impactBell_heavy_002'), 16)[:int(.9*SR)], 0, -11); m.add(thud('star_3', 'impactSoft_medium_000', 400, 2, .15), 0, -6); m.add(hp(semis(K('if', 'glass_005'), 7), 3500), 0.06, -10); return m.out(), 0.22, 0.6
@ev('gem', 'fb')
def _():
    m = Mix(.8); m.add(hp(semis(K('im', 'impactGlass_light_000'), 8), 1500), 0, -3); m.add(st('gem', 96, .3), 0.0, -6); m.add(st('gem', 100, .4), 0.07, -7); m.add(hp(K('ca', 'chip-lay-2'), 1500), 0, -12); return m.out(), 0.18, 0.4
@ev('coin', 'fb')
def _():
    m = Mix(.8); m.add(hp(semis(K('ca', 'chips-collide-1'), 4), 1200), 0, -3); m.add(st('coin', 91, .15), 0.04, -5); m.add(st('coin', 96, .4), 0.1, -4); return m.out(), 0.14, 0.35
@ev('chestShake', 'fb')
def _():
    m = Mix(1.0)
    for k, (t, nm) in enumerate(((0, 'impactWood_light_002'), (0.14, 'impactWood_light_003'), (0.3, 'impactWood_medium_000'), (0.44, 'impactWood_light_004'))):
        m.add(thud('chestShake', nm, 2500, -1 + (k % 2), .22), t, -4 + k)
        m.add(hp(K('ca', 'chips-handle-%d' % (k+1)), 900)[:int(.2*SR)], t, -9)
    return m.out(), 0.1, 0.3
@ev('unlock', 'fb')
def _():
    m = Mix(1.4); m.add(clk('unlock', 'click1'), 0, -6); m.add(thud('unlock', 'impactPlate_light_001', 3000, -3, .3), 0.02, -6)
    m.add(whoosh('unlock', 'up', .3, ('ca', 'card-fan-2'), 600, 7000), 0.08, -9)
    for k, n in enumerate((79, 84, 88)): m.add(st('unlock', n, .5), 0.2 + k*0.08, -4); 
    m.add(hp(semis(K('if', 'glass_006'), 6), 3500), 0.42, -10); return m.out(), 0.2, 0.5
@ev('offer', 'fb')
def _():
    m = Mix(.9); m.add(st('offer', 79, .3), 0, -4); m.add(st('offer', 88, .5), 0.09, -3); m.add(hp(semis(K('if', 'glass_001'), 6), 3000), 0.09, -11); return m.out(), 0.2, 0.45

# ---------------- jingles y recompensas grandes (categoría 'jg') ----------------
@ev('finish', 'jg', True)
def _():
    nm = 'finish'; m = Mix(3.2)
    mel = [(0, 72, .3), (.18, 76, .3), (.36, 79, .3), (.54, 84, .45), (.82, 79, .25), (1.0, 84, .9)]
    for t, n, d in mel: m.add(st(nm, n, d), t, -3); m.add(pz(nm, n-12, .3), t, -9)
    for n in (60, 64, 67): m.add(lp(pz(nm, n-12, .8), 2500), 1.0, -9)
    for n in (72, 76, 79, 84): m.add(semis(K('im', 'impactBell_heavy_000'), n-70)[:int(1.5*SR)] , 1.0, -17 + (0 if n == 72 else -3))
    m.add(whoosh(nm, 'up', .5, ('ca', 'card-fan-1'), 400, 8000), 0.1, -12)
    for k in range(6): m.add(hp(semis(K('if', 'glass_00%d' % (1 + k % 6)), 5 + k), 3500), 1.05 + k*0.09, -12 - k*0.6)
    m.add(thud(nm, 'impactSoft_heavy_003', 300, 0, .3), 1.0, -5)
    return m.out(), 0.28, 0.9
@ev('levelUp', 'jg', True)
def _():
    nm = 'levelUp'; m = Mix(3.6)
    run_ = [72, 74, 76, 79, 81, 84, 86, 88, 91]
    for k, n in enumerate(run_): m.add(st(nm, n, .25), k*0.075, -4 + k*0.2)
    m.add(whoosh(nm, 'up', .7, ('ca', 'card-fan-1'), 300, 10000), 0, -9)
    for n in (72, 76, 79, 84, 88): m.add(st(nm, n, 1.4), 0.78, -7)
    for n in (60, 67): m.add(lp(pz(nm, n, .9), 2000), 0.78, -8)
    for n in (72, 79, 84): m.add(semis(K('im', 'impactBell_heavy_000'), n-70)[:int(1.6*SR)], 0.78, -17)
    m.add(thud(nm, 'impactPlate_light_002', 2500, -4, .35), 0.76, -7)
    for k in range(8): m.add(hp(semis(K('if', 'glass_00%d' % (1 + k % 6)), 4 + k), 3500), 0.8 + k*0.085, -11 - k*0.5)
    for k in range(5): m.add(hp(K('ca', 'chip-lay-%d' % (1 + k % 3)), 1500), 0.85 + k*0.1, -14)
    return m.out(), 0.3, 1.0
@ev('chestOpen', 'jg', True)
def _():
    nm = 'chestOpen'; m = Mix(3.0)
    m.add(glide(lp(K('im', 'impactWood_heavy_000'), 2000), -4, 4), 0, -4); m.add(thud(nm, 'impactWood_medium_002', 2500, -3, .3), 0.18, -5)
    m.add(whoosh(nm, 'up', .5, ('ca', 'card-fan-2'), 400, 9000), 0.16, -8)
    m.add(thud(nm, 'impactSoft_heavy_004', 400, 0, .3), 0.5, -3)
    for n in (72, 79, 84, 88): m.add(st(nm, n, 1.1), 0.5, -6)
    m.add(semis(K('im', 'impactBell_heavy_000'), 2)[:int(1.5*SR)], 0.5, -13)
    for k in range(10): m.add(hp(semis(K('ca', 'chips-collide-%d' % (1 + k % 4)), (k % 5) * 2), 1500), 0.55 + k*0.07, -8 - k*0.4)
    for k, n in enumerate((84, 88, 91, 96, 100)): m.add(st(nm, n, .4), 0.7 + k*0.09, -7)
    for k in range(6): m.add(hp(semis(K('if', 'glass_00%d' % (1 + k % 6)), 6 + k), 3500), 0.6 + k*0.1, -12)
    return m.out(), 0.28, 0.9
@ev('dailyStreak', 'jg', True)
def _():
    nm = 'dailyStreak'; m = Mix(2.4)
    m.add(whoosh(nm, 'up', .6, ('ca', 'card-shuffle'), 300, 6000), 0, -8)
    m.add(lp(hp(K('ca', 'card-shuffle')[:int(.7*SR)], 2500), 9000), 0.05, -15)
    for k, n in enumerate((64, 67, 72, 76, 79)): m.add(st(nm, n, .35 if k < 4 else 1.0), 0.2 + k*0.12, -4 + k*0.3)
    for n in (60, 64, 67): m.add(lp(pz(nm, n, .9), 2200), 0.8, -8)
    for n in (72, 76): m.add(semis(K('im', 'impactBell_heavy_000'), n-70)[:int(1.3*SR)], 0.8, -17)
    for k in range(5): m.add(hp(semis(K('if', 'glass_00%d' % (1 + k % 6)), 4 + k), 3500), 0.85 + k*0.1, -12)
    return m.out(), 0.25, 0.8
@ev('goalReached', 'jg', True)
def _():
    nm = 'goalReached'; m = Mix(3.0)
    for k, n in enumerate((72, 76, 79, 84)): m.add(st(nm, n, .28), k*0.1, -3); m.add(pz(nm, n-12, .2), k*0.1, -9)
    for n in (72, 76, 79, 84, 88): m.add(st(nm, n, 1.3), 0.46, -7)
    for n in (60, 67): m.add(lp(pz(nm, n, .9), 2000), 0.46, -8)
    for n in (72, 79): m.add(semis(K('im', 'impactBell_heavy_000'), n-70)[:int(1.4*SR)], 0.46, -17)
    m.add(thud(nm, 'impactPlate_light_000', 2500, -3, .3), 0.45, -7)
    for k in range(7): m.add(hp(semis(K('ca', 'chips-collide-%d' % (1 + k % 4)), (k % 4) * 2), 1800), 0.5 + k*0.08, -11 - k*0.4)
    for k in range(5): m.add(hp(semis(K('if', 'glass_00%d' % (1 + k)), 5 + k), 3500), 0.55 + k*0.09, -11)
    return m.out(), 0.28, 0.9
@ev('onboardingDone', 'jg', True)
def _():
    nm = 'onboardingDone'; m = Mix(3.4)
    prog = [(0, (60, 64, 67), 72), (.42, (65, 69, 72), 77), (.84, (67, 71, 74), 79), (1.26, (60, 64, 67, 72), 84)]
    for t, ch, mel in prog:
        for n in ch: m.add(lp(pz(nm, n, .6 if t < 1.2 else 1.2), 2600), t, -8)
        m.add(st(nm, mel, .35 if t < 1.2 else 1.3), t, -3); m.add(st(nm, mel+7 if mel < 80 else mel+4, .3 if t < 1.2 else 1.0), t + .05, -9)
    for n in (72, 79): m.add(semis(K('im', 'impactBell_heavy_000'), n-70)[:int(1.6*SR)], 1.26, -16)
    m.add(whoosh(nm, 'up', .5, ('ca', 'card-fan-1'), 500, 8000), 1.1, -11)
    for k in range(6): m.add(hp(semis(K('if', 'glass_00%d' % (1 + k % 6)), 4 + k), 3500), 1.32 + k*0.09, -12)
    return m.out(), 0.3, 1.0

# alias de nombre de evento de la app -> archivos (ver build.py)
