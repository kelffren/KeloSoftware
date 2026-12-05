# KELO TS — inference adaptation
Sources: imported OpenVoice openvoice/api.py, demo_part3.ipynb; MeloTTS melo/api.py, download_utils.py, utils.py. Preserve upstream licenses.
- OpenVoice ToneColorConverter.extract_se: reference waveform -> spectrogram -> reference encoder -> embedding. Enroll once with consent, clear on exit.
- MeloTTS TTS.tts_to_file: normalization, phonemes, tones, optional BERT, acoustic inference, waveform. Keep one language loaded on CPU; do not force disable_bert because checkpoint compatibility and quality require testing.
- OpenVoice convert: base waveform + source/target embeddings -> converted waveform. Cache source embedding per language (0b12f68). Preserve watermark support. Temporary WAV removed after conversion.
- No training, Gradio, notebook UI, optimizer or dataset pipeline in KELO runtime.
- Next: measure RSS and cold/warm real-time factor on Huawei 8 GB; inspect BERT cache behavior (may retain models across languages), validate official weights and dependency licenses, then build bounded authenticated meeting adapter. No guarantee of realtime or offline operation until all dependencies are cached and measured.
- Value: multilingual sales and Academy access. Free local engine; managed hosting only a hypothesis. KPI latency, peak RSS, intelligibility, consent/revocation. No new spend. Runtime not verified.
