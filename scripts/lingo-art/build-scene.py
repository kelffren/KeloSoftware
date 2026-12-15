#!/usr/bin/env python3
"""KeloLingo · build-scene.py — escena de Nueva York (gen/escena-ny-wide.jpg) → WebP de escritorio y móvil (recorte 4:5).
Uso: python3 build-scene.py [OUT_DIR]. Sin alfa; objetivo < 120 KB cada uno."""
import sys, os
from PIL import Image
W = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(W, "out")
os.makedirs(OUT, exist_ok=True)
im = Image.open(os.path.join(W, "gen", "escena-ny-wide.jpg")).convert("RGB")
w, h = im.size
def save(img, name, q):
    p = os.path.join(OUT, name); img.save(p, "WEBP", quality=q, method=6)
    while os.path.getsize(p) > 118 * 1024 and q > 40:
        q -= 6; img.save(p, "WEBP", quality=q, method=6)
    print(name, img.size, os.path.getsize(p))
save(im.resize((1100, round(1100 * h / w)), Image.LANCZOS), "escena-ny-escritorio.webp", 78)
c = im.crop((int(.23 * w), 0, int(.23 * w) + int(h * .8), h)).resize((560, 700), Image.LANCZOS)
save(c, "escena-ny-movil.webp", 78)
