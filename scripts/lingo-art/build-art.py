#!/usr/bin/env python3
"""KeloLingo · build-art.py — recorta fondo (rembg, MIT) y exporta WebP optimizado.
Uso: venv-rembg/bin/python build-art.py [OUT_DIR]   (entrada: gen/*.jpg, salida WebP con alfa)
Poses/personajes/objetos: alto máx 640 px (≈2x retina). Iconos y nodos: 256 px. Fondo: 720x1280 sin alfa."""
import sys, os, glob, io
from PIL import Image
from rembg import remove, new_session
W = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(W, "out")
os.makedirs(OUT, exist_ok=True)
sess = new_session("isnet-general-use") if os.environ.get("KL_MODEL") == "isnet" else new_session("u2net")
SIZES = {"guia": 640, "chispa": 360, "cofre": 360, "nodo": 256, "unidad": 256}
def target(name):
    for k, v in SIZES.items():
        if name.startswith(k): return v
    return 512
for p in sorted(glob.glob(os.path.join(W, "gen", "*.jpg"))):
    name = os.path.splitext(os.path.basename(p))[0]
    if name.startswith("_"): continue
    im = Image.open(p).convert("RGB")
    if name == "fondo-mapa":
        im = im.resize((540, 960), Image.LANCZOS)
        im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=70, method=6)
    else:
        cut = remove(im, session=sess, alpha_matting=False, post_process_mask=True)
        bb = cut.getbbox()
        if bb: cut = cut.crop(bb)
        t = target(name); cut.thumbnail((t, t), Image.LANCZOS)
        q = 80 if name.startswith("guia") else 82
        cut.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=q, method=6, alpha_quality=90)
    print(name, os.path.getsize(os.path.join(OUT, name + ".webp")))
