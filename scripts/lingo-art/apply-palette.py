#!/usr/bin/env python3
"""KeloLingo · apply-palette.py — migra la paleta verde/dorado KELO a la paleta del guía (mostaza, negro, camel, crema, turquesa, plata).
Uso: python3 apply-palette.py <site/lingo>   (idempotente: solo reemplaza colores de la paleta anterior)"""
import re, sys, glob, os
root = sys.argv[1]
HEX = {"263d30":"1f1a14","2e4a3a":"2b2620","1b2c22":"14110d","16241b":"0f0d0a","182a20":"14110d","1a2a20":"0f0d0a","101910":"0a0806",
 "b59a69":"f2b01e","e4d3a8":"ffd76a","8c7348":"b87a00","8a744c":"b87a00","6e5a38":"8f5e00","ddbe82":"ffd36b","b45a32":"9c5a18","2f6f6a":"0b7f7b",
 "faf6ed":"fff7e6","e7dfce":"ebddba","e4d9c4":"ebddba","47614f":"5a4e3f","f1e7d3":"fff0c8","c0453e":"c23a35","2e7d4f":"2e7d4f","54687f":"4f6579","9a7b24":"8f5e00","6e5560":"7a4b2a","c9b07f":"e0a526"}
RGB = {"38,61,48":"31,26,20","181,154,105":"242,176,30","250,246,237":"255,247,230","47,111,106":"11,127,123","27,44,34":"20,17,13","138,116,76":"184,122,0"}
def sub(s):
    s = re.sub(r"#([0-9a-fA-F]{6})\b", lambda m: "#"+HEX.get(m.group(1).lower(), m.group(1)) if m.group(1).lower() in HEX else m.group(0), s)
    for a,b in RGB.items():
        s = re.sub(r"rgba\(\s*"+a.replace(",",r"\s*,\s*")+r"\s*,", "rgba("+b+",", s)
    return s
for f in glob.glob(os.path.join(root,"*.css"))+glob.glob(os.path.join(root,"*.mjs"))+[os.path.join(root,"index.html")]:
    if os.path.basename(f) in ("content.mjs","cast.mjs"): continue
    t = open(f,encoding="utf8").read(); n = sub(t)
    if n != t: open(f,"w",encoding="utf8").write(n); print("palette:", os.path.basename(f))
