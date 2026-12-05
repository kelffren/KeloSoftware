#!/usr/bin/env python3
"""Generate missing listen-clip MP3s for KeloLingo and Academy English phrases.

Prefers edge-tts (en-US-JennyNeural / es-ES-ElviraNeural). If that service is
unavailable, uses gTTS (Google Translate TTS, US English / Spanish). Both are $0.
Incremental: existing files with size > 200 bytes are kept. Run from the repo root:
  python3 scripts/visual/generate-speech.py
"""
from __future__ import annotations
import asyncio, hashlib, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "packages/kelo-visual/src/speech"
VOICE = {"en-US": "en-US-JennyNeural", "en": "en-US-JennyNeural", "es-ES": "es-ES-ElviraNeural", "es": "es-ES-ElviraNeural"}

def speech_id(lang: str, text: str) -> str:
    return hashlib.sha256(f"{lang}\n{text}".encode()).hexdigest()[:20]

def phrases():
    raw = subprocess.check_output(
        ["node", str(ROOT / "scripts/visual/collect-speech.mjs"), "--json"], cwd=ROOT
    )
    return json.loads(raw)

def recompress(tmp: Path, dest: Path):
    subprocess.check_call([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp),
        "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", str(dest),
    ])
    tmp.unlink(missing_ok=True)

async def try_edge(text, voice, dest: Path) -> bool:
    try:
        import edge_tts
        tmp = dest.with_suffix(".tmp.mp3")
        await edge_tts.Communicate(text, voice, rate="-5%").save(str(tmp))
        recompress(tmp, dest)
        return True
    except Exception as e:
        print("edge-tts unavailable:", type(e).__name__, file=sys.stderr)
        return False

def synth_gtts(text, lang, dest: Path):
    from gtts import gTTS
    tmp = dest.with_suffix(".tmp.mp3")
    tld, glang = ("us", "en") if lang.startswith("en") else ("com", "es")
    gTTS(text, lang=glang, tld=tld, slow=False).save(str(tmp))
    recompress(tmp, dest)

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    items = phrases()
    use_edge = await try_edge("hello", VOICE["en-US"], OUT / "_probe.mp3")
    (OUT / "_probe.mp3").unlink(missing_ok=True)
    engine = "edge-tts" if use_edge else "gtts"
    print("engine", engine, "phrases", len(items))
    manifest = []
    sem = asyncio.Semaphore(4)

    async def run(item):
        lang, text = item["lang"], item["text"]
        vid = speech_id(lang, text)
        dest = OUT / f"{vid}.mp3"
        if use_edge:
            voice = VOICE.get(lang) or VOICE["en-US"]
        else:
            voice = "gTTS en tld=us" if lang.startswith("en") else "gTTS es"
        async with sem:
            if dest.exists() and dest.stat().st_size > 200:
                used_engine = "cached"
            elif use_edge:
                ok = await try_edge(text, voice, dest)
                if not ok:
                    synth_gtts(text, lang, dest)
                    voice = "gTTS en tld=us" if lang.startswith("en") else "gTTS es"
                    used_engine = "gtts"
                else:
                    used_engine = "edge-tts"
            else:
                await asyncio.to_thread(synth_gtts, text, lang, dest)
                used_engine = "gtts"
            data = dest.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        manifest.append({
            "id": "speech." + vid, "hash": vid, "file": vid + ".mp3", "text": text,
            "lang": lang, "voice": voice, "engine": used_engine,
            "why": item.get("why"), "course": item.get("course"),
            "sha256": sha, "bytes": len(data),
        })
        print(f"ok {vid} {lang} {len(data)} {text[:70]}")

    await asyncio.gather(*(run(i) for i in items))
    manifest.sort(key=lambda x: (x["lang"], x["text"]))
    (OUT / "manifest.json").write_text(json.dumps({
        "generatedBy": "scripts/visual/generate-speech.py",
        "engine": engine, "voices": VOICE, "count": len(manifest), "clips": manifest,
    }, ensure_ascii=False, indent=1) + "\n")
    lines = ["/** Clips de escucha. No editar a mano: python3 scripts/visual/generate-speech.py */", "export const SPEECH = Object.freeze({"]
    for c in manifest:
        rec = {k: c[k] for k in ("id", "hash", "file", "text", "lang", "voice", "sha256")}
        lines.append("  %s: Object.freeze(%s)," % (json.dumps("speech." + c["hash"]), json.dumps(rec, ensure_ascii=False)))
    lines.append("});")
    (OUT / "manifest.js").write_text("\n".join(lines) + "\n")
    print("wrote", len(manifest), "clips via", engine)

if __name__ == "__main__":
    asyncio.run(main())
