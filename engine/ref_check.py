"""Check a reference clip before using it:  indicf5-venv/bin/python ref_check.py <wav> "expected words"
Prints duration, peak, noise floor and what Whisper-small (Bengali) hears. Whisper writes Bangla in Devanagari, so compare the sounds, not the letters."""
import sys, numpy as np, soundfile as sf
wav, expected = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else ""
a, sr = sf.read(wav, dtype="float32"); a = a.mean(1) if a.ndim > 1 else a
dur = len(a) / sr; peak = float(np.abs(a).max())
fr = np.array_split(a, max(1, int(dur / 0.05))); rms = np.array([np.sqrt((f ** 2).mean()) + 1e-9 for f in fr])
noise_db = 20 * np.log10(np.percentile(rms, 10)); speech_db = 20 * np.log10(np.percentile(rms, 90))
print(f"duration {dur:.1f}s | peak {peak:.2f} | speech {speech_db:.0f} dB | noise floor {noise_db:.0f} dB | SNR ~{speech_db - noise_db:.0f} dB")
if peak > 0.98: print("WARNING: clipped, record a little quieter")
if speech_db - noise_db < 25: print("WARNING: noisy room, move somewhere quieter")
from transformers import pipeline
p = pipeline("automatic-speech-recognition", model="openai/whisper-small", device=-1)
t = p({"raw": a, "sampling_rate": sr}, generate_kwargs={"language": "bengali", "task": "transcribe", "no_repeat_ngram_size": 3})["text"].strip()
print("whisper hears:", t); print("expected:     ", expected)
