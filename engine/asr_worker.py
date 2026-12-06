"""Word-timestamped speech recognition: faster-whisper (CTranslate2, int8 on CPU) with Whisper large-v3-turbo.
Runs in the torch venv (config.json "asr_python", falling back to "indicf5_python"); talk.py calls it.

  python asr_worker.py <audio.wav> <bn|en> <out.json> [model]

Measured on 4 CPU cores: about 2.5 GB RAM; the transformers pipeline needed 11.7 GB per 30 s window and was killed on longer clips.
Bangla: the TIMINGS are good, but the SPELLING is phonetic and often wrong. Never publish its text: correct it
(or use the script) and run `talk.py align`, which keeps the timings and replaces the words.
"""
import sys, json, os

def main(wav, lang, out, model="deepdml/faster-whisper-large-v3-turbo-ct2"):
    from faster_whisper import WhisperModel
    m = WhisperModel(model, device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 4)
    import numpy as np, soundfile as sf
    a, sr = sf.read(wav, dtype="float32"); a = a if a.ndim == 1 else a.mean(1)
    if sr != 16000:   # talk.py already writes 16 kHz mono; resample anything else (decoding via PyAV is avoided: version clashes)
        import scipy.signal as ss; a = ss.resample_poly(a, 16000, sr).astype(np.float32)
    a = np.concatenate([a, np.zeros(16000, np.float32)])   # 1 s of tail room: speech that ends at the file edge makes Whisper degenerate
    segs, info = m.transcribe(a, language={"bn": "bn", "en": "en"}.get(lang, lang), task="transcribe", word_timestamps=True,
                              beam_size=5, vad_filter=False, condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in s.words or []:
            t = w.word.strip()
            if t: words.append({"w": t, "s": round(w.start, 3), "e": round(max(w.end, w.start + 0.05), 3), "p": round(w.probability, 3)})
    json.dump({"lang": lang, "model": model, "duration": round(info.duration, 3), "words": words}, open(out, "w"), ensure_ascii=False, indent=0)
    print(f"{len(words)} words, {info.duration:.1f}s")

if __name__ == "__main__":
    main(*sys.argv[1:])
