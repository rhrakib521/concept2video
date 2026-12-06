#!/usr/bin/env python3
"""Bangla take checker for IndicF5 lines (runs in the IndicF5 venv: faster-whisper, librosa, soundfile).

usage: bn_qa.py in.json out.json
in.json : [{"key","wav","text", "question":bool, "dental":[words], "pieces":[words]}]
out.json: {key: {"pass":bool, "score":float, "reasons":[...], "heard":"..."}}

Checks (all measured, nothing guessed):
  dental   every spoken "সোলার" must start with a dental s (fricative centroid > 5.5 kHz), not the palatal শ sound (~3-3.8 kHz)
  pieces   place names / acronyms must come out as ONE clean word: Whisper hears them (fuzzy match), with no inserted vowel
           (লালো মনিরহাট) and no pause inside the word
  question a line ending in "?" must rise at the end: median pitch of the last 0.3 s voiced >= +3 semitones over the line body
The score is used to keep the best take when no take passes in the allowed number of rounds.
"""
import json, re, sys, difflib, warnings
import numpy as np, soundfile as sf, librosa
warnings.filterwarnings("ignore")

RISE_MIN = 3.0          # semitones, end of a question over the body of the line
DENTAL_HZ = 5500        # sibilant centroid: dental s ~6.7-7.6 kHz, palatal sh ~2.8-3.8 kHz
_M = None


def whisper():
    global _M
    if _M is None:
        from faster_whisper import WhisperModel
        _M = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
    return _M


def norm(s):
    s = re.sub("[‌‍়্ঁ]", "", s)
    for a, b in (("য়", "য"), ("ং", "ঙ"), ("ড়", "র"), ("ঢ়", "র"), ("ণ", "ন"),
                 ("শ", "স"), ("ষ", "স"), ("ী", "ি"), ("ূ", "ু"), ("ৎ", "ত"),
                 ("য", ""), ("হ", "")):   # য and হ are weak/optional in speech and Whisper spelling; ignored on both sides
        s = s.replace(a, b)
    return re.sub(r"[^ঀ-৿]", "", s)


def load(path):
    a, sr = sf.read(path, dtype="float32")
    a = a if a.ndim == 1 else a.mean(1)
    return a, sr


def fricatives(a, sr):
    S = np.abs(librosa.stft(a, n_fft=1024, hop_length=120)) ** 2
    f = librosa.fft_frequencies(sr=sr, n_fft=1024)
    hf = S[f >= 3500].sum(0); lf = S[f < 1500].sum(0) + 1e-12; en = S.sum(0)
    on = (hf / (hf + lf) > 0.6) & (en > en.max() * 1e-4)
    out, i = [], 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            if j - i >= 5:
                band = S[f >= 2000][:, i:j]
                out.append((i * 120 / sr, float((band.sum(1) * f[f >= 2000]).sum() / band.sum())))
            i = j
        else:
            i += 1
    return out


def words_of(a, sr):
    y = librosa.resample(a, orig_sr=sr, target_sr=16000)
    segs, _ = whisper().transcribe(y, language="bn", word_timestamps=True, beam_size=5)
    return [w for s in segs for w in s.words]


def speech_bounds(a, sr):
    e = np.convolve(np.abs(a), np.ones(int(0.02 * sr)) / int(0.02 * sr), "same")
    on = np.where(e > e.max() * 0.03)[0]
    return (on[0] / sr, on[-1] / sr) if len(on) else (0.0, len(a) / sr)


def check_dental(text, a, sr, fr, stems):
    """Each spoken stem (সোলার...) must start on a dental s. Position of the k-th stem is estimated from its place in the line's text
    (speech rate is near uniform), then a high-centroid sibilant has to start in a window around it; Whisper word times are not used
    because its Bangla hearing hallucinates words."""
    t0, t1 = speech_bounds(a, sr); dur = t1 - t0; pos = []
    for stem in stems:
        for m in re.finditer(re.escape(stem), text): pos.append(m.start())
    pos.sort(); reasons, good = [], 0
    for p in pos:
        te = t0 + dur * p / max(1, len(text)); near = [(round(t, 2), round(c)) for t, c in fr if te - 0.55 <= t <= te + 0.55]
        if any(c > DENTAL_HZ for _, c in near): good += 1
        else: reasons.append(f"সোলার at ~{te:.1f}s not a dental s {near}")
    n_dental = sum(1 for _, c in fr if c > DENTAL_HZ)
    if n_dental < len(pos) and not reasons: reasons.append(f"only {n_dental} dental s for {len(pos)} সোলার")   # each stem needs its own sibilant
    return reasons, good / max(1, len(pos))


def surface(text, stem):
    m = re.search(re.escape(stem) + r"[ঀ-৿]*", text)
    return m.group(0) if m else stem


def check_piece(text, word, ws):
    target = norm(surface(text, word))
    best = (0.0, None, None)
    for i in range(len(ws)):
        for k in range(1, 5):
            win = ws[i:i + k]
            if len(win) < k: break
            j = norm("".join(w.word for w in win))
            if not j: continue
            r = difflib.SequenceMatcher(None, target, j).ratio()
            if r > best[0] + 1e-9: best = (r, win, j)
    r, win, j = best
    if win is None or r < 0.72: return [f"{word}: not heard as the word (best match {r:.2f})"], r
    reasons = []
    for a, b in zip(win, win[1:]):
        if b.start - a.end > 0.15: reasons.append(f"{word}: pause {b.start-a.end:.2f}s inside the word")
    sm = difflib.SequenceMatcher(None, target, j)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        ins = j[j1:j2] if op in ("insert", "replace") and j2 - j1 > i2 - i1 else ""
        if re.search("[ািুেোঅআইউএও]", ins): reasons.append(f"{word}: extra vowel '{ins}' in '{''.join(w.word for w in win).strip()}'")
    return reasons, r - 0.2 * len(reasons)


def rise_of(a, sr):
    y = librosa.resample(a, orig_sr=sr, target_sr=16000)
    f0, v, _ = librosa.pyin(y, fmin=70, fmax=190, sr=16000, frame_length=1024, hop_length=160)   # male range: no octave jumps
    ok = ~np.isnan(f0)
    if ok.sum() < 20: return None
    t = np.arange(len(f0)) * 0.01; te = t[ok].max()
    st = 12 * np.log2(f0 / np.nanmedian(f0[ok]))
    tail = st[ok & (t >= te - 0.3)]
    if len(tail) < 5: return None
    return float(np.median(tail))


def main(inp, outp):
    jobs = json.load(open(inp)); res = {}
    for j in jobs:
        a, sr = load(j["wav"]); reasons, score = [], 0.0; ws = []
        need_w = j.get("pieces")
        if need_w: ws = words_of(a, sr)
        if j.get("dental"):
            r, s = check_dental(j["text"], a, sr, fricatives(a, sr), j["dental"]); reasons += r; score += s
        for w in j.get("pieces") or []:
            r, s = check_piece(j["text"], w, ws); reasons += r; score += s
        if j.get("question"):
            rs = rise_of(a, sr)
            if rs is None: reasons.append("question: no voiced tail to measure"); rs = -9.0
            elif rs < RISE_MIN: reasons.append(f"question: end rise {rs:+.1f} st (< +{RISE_MIN:.0f})")
            score += max(-1.0, min(2.0, rs / RISE_MIN))
        res[j["key"]] = {"pass": not reasons, "score": round(score, 3), "reasons": reasons, "heard": " ".join(w.word.strip() for w in ws)}
        print(("PASS " if not reasons else "FAIL ") + j["key"], j["text"][:40], "|", "; ".join(reasons), flush=True)
    json.dump(res, open(outp, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
