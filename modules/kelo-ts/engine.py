"""KELO TS: local, consented voice synthesis. No network server or automatic downloads."""
import argparse
import gc
import json
import os
import tempfile
import time
from pathlib import Path

class Engine:
    def __init__(self, checkpoints, models):
        import torch
        from openvoice.api import ToneColorConverter
        self.torch = torch
        torch.set_num_threads(min(4, os.cpu_count() or 1))
        self.root = Path(checkpoints)
        self.models = Path(models)
        self.converter = ToneColorConverter(str(self.root / "converter/config.json"), device="cpu")
        self.converter.load_ckpt(str(self.root / "converter/checkpoint.pth"))
        self.model = self.language = self.voice = None
        self.source_embedding = None
        self.speaker_id = None

    def enroll(self, reference, consent=False):
        if not consent:
            raise PermissionError("Explicit speaker consent required")
        import soundfile as sf
        info = sf.info(reference)
        if not 3 <= info.duration <= 20:
            raise ValueError("Use a clean WAV reference of 3–20 seconds")
        self.clear()
        self.voice = self.converter.extract_se(str(reference))

    def clear(self):
        self.voice = None

    def synthesize(self, text, language, output):
        if self.voice is None:
            raise PermissionError("No consented voice enrolled")
        if language not in ("ES", "EN", "ZH", "FR", "JP", "KR") or not 1 <= len(text.strip()) <= 300:
            raise ValueError("Unsupported language or phrase length")
        start = time.perf_counter()
        if self.language != language:
            from melo.api import TTS
            self.model = self.language = None
            gc.collect()
            folder = self.models / language
            if not all((folder / name).is_file() for name in ("config.json", "checkpoint.pth")):
                raise FileNotFoundError("Install approved local language checkpoints first")
            self.model = TTS(language=language, device="cpu", config_path=str(folder / "config.json"), ckpt_path=str(folder / "checkpoint.pth"))
            speakers = self.model.hps.data.spk2id
            key = next(iter(speakers))
            source = self.root / "base_speakers/ses" / (key.lower().replace("_", "-") + ".pth")
            self.source_embedding = self.torch.load(str(source), map_location="cpu", weights_only=True)
            self.speaker_id = speakers[key]
            self.language = language
        with tempfile.TemporaryDirectory(prefix="kelo-ts-") as tmp:
            base = str(Path(tmp) / "base.wav")
            self.model.tts_to_file(text, self.speaker_id, base, quiet=True)
            self.converter.convert(base, self.source_embedding, self.voice, output_path=str(output), message="@KELO")
        import soundfile as sf
        duration = sf.info(output).duration
        elapsed = time.perf_counter() - start
        return {"seconds": elapsed, "audio_seconds": duration, "real_time_factor": elapsed / duration if duration else None}

def benchmark(engine, phrases, language, output_dir):
    """Reuse one enrolled voice and one loaded model across phrases."""
    directory = Path(output_dir)
    directory.mkdir(parents=True, exist_ok=True)
    results = []
    for i, phrase in enumerate(phrases):
        result = engine.synthesize(phrase, language, directory / f"phrase-{i:03d}.wav")
        results.append(result)
    return {"cold": results[0] if results else None, "warm": results[1:]}

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    for arg in ("checkpoints", "models", "reference", "text", "language", "output"):
        p.add_argument("--" + arg, required=True)
    p.add_argument("--speaker-consent", action="store_true")
    a = p.parse_args()
    if not a.speaker_consent:
        p.error("Speaker consent required")
    engine = Engine(a.checkpoints, a.models)
    try:
        engine.enroll(a.reference, consent=True)
        print(json.dumps(engine.synthesize(a.text, a.language, a.output)))
    finally:
        engine.clear()
