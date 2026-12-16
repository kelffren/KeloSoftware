#!/usr/bin/env python3
# Trío CTA animado KELO estilo Talk English: like + SUBSCRIBE + campana,
# manita que clica en secuencia, bucle 7 s con alfa. Asset generado una vez.
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS, DUR = 560, 140, 15, 7.0
OUT = "/tmp/kelo-cta/frames"
os.makedirs(OUT, exist_ok=True)
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def emoji(ch, size):
    f = ImageFont.truetype(EMOJI, 109)
    im = Image.new("RGBA", (140, 140), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((15, 15), ch, font=f, embedded_color=True)
    im = im.crop(im.getbbox())
    return im.resize((size, size), Image.LANCZOS)

THUMB = emoji("\U0001F44D", 52)
BELL = emoji("\U0001F514", 52)
HAND = emoji("\U0001F446", 56)

def smooth(a, b, t):
    if t <= a: return 0.0
    if t >= b: return 1.0
    x = (t - a) / (b - a)
    return x * x * (3 - 2 * x)

def lerp(p, q, k): return (p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)

# Centros: like / botón / campana
LIKE, BTN, BELL_C = (56, 70), (262, 70), (468, 70)
BTN_BOX = (122, 26, 402, 114)

def cursor_pos(t):
    # keyframes: (tiempo, pos) la punta del dedo apunta al centro del elemento
    keys = [(0.6, (150, 190)), (1.35, (LIKE[0] + 14, LIKE[1] + 30)),
            (1.9, (LIKE[0] + 14, LIKE[1] + 30)), (2.55, (BTN[0] + 14, BTN[1] + 30)),
            (3.1, (BTN[0] + 14, BTN[1] + 30)), (3.85, (BELL_C[0] + 14, BELL_C[1] + 30)),
            (4.5, (BELL_C[0] + 14, BELL_C[1] + 30)), (5.3, (560, 190))]
    if t < keys[0][0] or t > keys[-1][0]: return None
    for (t0, p0), (t1, p1) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            return lerp(p0, p1, smooth(t0, t1, t))
    return None

def click_dip(t, tc):
    return 1 - 0.16 * math.exp(-((t - tc) / 0.09) ** 2)

def frame(t):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    liked = t >= 1.45
    subscribed = t >= 2.65
    # sombra suave
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    for c in (LIKE, BELL_C):
        sd.ellipse([c[0] - 44, c[1] - 40, c[0] + 44, c[1] + 48], fill=(0, 0, 0, 110))
    sd.rounded_rectangle([BTN_BOX[0], BTN_BOX[1] + 5, BTN_BOX[2], BTN_BOX[3] + 5], 20, fill=(0, 0, 0, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    d = ImageDraw.Draw(im)
    # botón
    bs = click_dip(t, 2.6)
    bw, bh = (BTN_BOX[2] - BTN_BOX[0]) * bs, (BTN_BOX[3] - BTN_BOX[1]) * bs
    box = [BTN[0] - bw / 2, BTN[1] - bh / 2, BTN[0] + bw / 2, BTN[1] + bh / 2]
    d.rounded_rectangle(box, 20, fill=(229, 229, 229, 255) if subscribed else (230, 33, 23, 255))
    txt = "SUSCRITO \u2713" if subscribed else "SUBSCRIBE"
    f = ImageFont.truetype(BOLD, 40)
    tw = d.textlength(txt, font=f)
    d.text((BTN[0] - tw / 2, BTN[1] - 25), txt, font=f,
           fill=(51, 51, 51, 255) if subscribed else (255, 255, 255, 255))
    # círculos
    for c, tc, gold in ((LIKE, 1.4, liked), (BELL_C, 3.9, False)):
        r = 44 * click_dip(t, tc)
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r],
                  fill=(255, 209, 102, 255) if gold else (255, 255, 255, 255))
    # ripple al clicar
    for c, tc in ((LIKE, 1.4), (BELL_C, 3.9)):
        k = (t - tc) / 0.45
        if 0 <= k <= 1:
            r = 44 + 26 * k
            d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r],
                      outline=(255, 255, 255, int(200 * (1 - k))), width=4)
    # iconos
    ts = int(52 * (1 + 0.35 * math.exp(-((t - 1.5) / 0.12) ** 2)))
    th = THUMB.resize((ts, ts), Image.LANCZOS)
    im.alpha_composite(th, (LIKE[0] - ts // 2, LIKE[1] - ts // 2))
    ang = 0
    if t >= 3.95:
        dt = t - 3.95
        ang = 20 * math.exp(-dt * 2.2) * math.sin(dt * 14)
    bell = BELL.rotate(ang, resample=Image.BICUBIC, center=(26, 4), expand=True)
    im.alpha_composite(bell, (BELL_C[0] - bell.width // 2, BELL_C[1] - 30))
    # manita
    pos = cursor_pos(t)
    if pos:
        dip = min(click_dip(t, 1.4), click_dip(t, 2.6), click_dip(t, 3.9))
        hs = int(56 * (0.82 + 0.18 * dip))
        hand = HAND.resize((hs, hs), Image.LANCZOS)
        im.alpha_composite(hand, (int(pos[0] - hs * 0.72), int(pos[1] - hs * 0.95)))
    # pop-in + fundido de cierre del bucle
    scale = 0.86 + 0.14 * smooth(0, 0.45, t)
    alpha = smooth(0, 0.3, t) * (1 - smooth(6.68, 6.97, t))
    if scale != 1:
        nw, nh = int(W * scale), int(H * scale)
        im = im.resize((nw, nh), Image.LANCZOS)
        canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        canvas.alpha_composite(im, ((W - nw) // 2, (H - nh) // 2))
        im = canvas
    if alpha < 1:
        a = im.getchannel("A").point(lambda v: int(v * alpha))
        im.putalpha(a)
    return im

n = int(FPS * DUR)
for i in range(n):
    frame(i / FPS).save(f"{OUT}/f{i:03d}.png")
print("frames", n)
