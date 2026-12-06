#!/usr/bin/env python3
"""Talking-head editing (Rakib's own footage, Bangla or English): transcribe → align → plan → render with edit.py.

  python3 engine/talk.py transcribe <video> --lang bn|en          → <video>.words.json + <video>.transcript.txt (DRAFT text)
  python3 engine/talk.py align <video> <correct.txt>              → <video>.aligned.json (correct words on ASR timings)
  python3 engine/talk.py plan <video> --lang bn|en [options]      → projects/<p>/edit.json + captions_16x9.ass / captions_9x16.ass
  python3 engine/edit.py projects/<p>/edit.json                   → final mp4 (+ 9:16) with captions burned in

Text: Whisper's Bangla spelling is unreliable. Never publish the draft transcript. Correct it (or use Rakib's script),
save it as a .txt, run `align`, and show Rakib the captions text before burning.

plan options:
  --project <dir>         where edit.json, captions and output go (default projects/talk-<video name>)
  --gap 0.4               cut pauses longer than this (s); the cut leaves `--keep 0.12` s of breath
  --punch 1.12            alternate jump cuts between 100 % and this scale (0 = off); keyword lines get +0.08
  --keywords "a,b,c"      words shown in the keyword colour (and punched in harder)
  --accent "#FFD23F"      colour of the word being spoken
  --name "…" --title "…"  lower third at the start (only what Rakib gives)
  --music <mood|file>     soft bed under the voice (default none); --music-volume 0.10
  --no-fillers            keep fillers (um/uh, উম…)
"""
import os, sys, json, re, subprocess, difflib, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import captions

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILLERS = {"en": {"um", "uh", "erm", "er", "ah", "hmm", "mm", "uhm", "umm"}, "bn": {"উম", "উমম", "আঁ", "এঁ", "হুম", "অ্যাঁ"}}


def cfg(): p = os.path.join(ROOT, "config.json"); return json.load(open(p)) if os.path.exists(p) else {}
def run(c): subprocess.run(c, check=True)
def dur(path): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, text=True).stdout)


# ------------------------------------------------------------------ transcribe
def transcribe(video, lang):
    base = os.path.splitext(video)[0]; out = base + ".words.json"
    py = cfg().get("asr_python") or cfg().get("indicf5_python") or sys.executable
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "a.wav"); run(["ffmpeg", "-v", "error", "-y", "-i", video, "-ac", "1", "-ar", "16000", w])
        run([py, "-I", os.path.join(ROOT, "engine", "asr_worker.py"), w, lang, out])
    words = json.load(open(out))["words"]
    lines, cur = [], []
    for i, x in enumerate(words):
        cur.append(x["w"])
        if i + 1 == len(words) or words[i + 1]["s"] - x["e"] > 0.6: lines.append(" ".join(cur)); cur = []
    open(base + ".transcript.txt", "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print(out); print(base + ".transcript.txt  (DRAFT: correct the spelling, then run align)")
    return out


# ------------------------------------------------------------------ align correct text onto ASR timings
_BN = str.maketrans({"ী": "ি", "ূ": "ু", "ণ": "ন", "ষ": "স", "শ": "স", "য": "জ", "ৎ": "ত", "ং": "ঙ", "ৈ": "ে", "ৌ": "ো", "্": "", "়": ""})
_BN2 = [("\u09dc", "র"), ("\u09dd", "র"), ("\u09df", "য"), ("ড\u09bc", "র"), ("ঢ\u09bc", "র"), ("য\u09bc", "য")]   # ড় ঢ় য় (either encoding)
def _norm(w, lang):
    w = w.lower(); w = re.sub(r"[^\w\u0980-\u09FF]", "", w)
    if lang != "bn": return w
    for a, b in _BN2: w = w.replace(a, b)
    return w.translate(_BN)
def _sim(a, b): return difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0.0


def align_words(asr, text, lang):
    """DP alignment of correct text words to ASR words. Moves: 1:1, 2 ASR→1 text, 1 ASR→2 text, skip ASR, skip text.
    Returns [{"w", "s", "e"}] for every text word, with timings from ASR (split/interpolated where needed)."""
    T = text.split(); A = asr; n, m = len(A), len(T)
    an = [_norm(x["w"], lang) for x in A]; tn = [_norm(x, lang) for x in T]
    INF = 1e9; band = max(40, abs(n - m) + 40)
    D = [[INF] * (m + 1) for _ in range(n + 1)]; P = [[None] * (m + 1) for _ in range(n + 1)]; D[0][0] = 0
    for i in range(n + 1):
        jc = i * m / max(1, n)
        for j in range(max(0, int(jc - band)), min(m, int(jc + band)) + 1):
            d = D[i][j]
            if d >= INF: continue
            def go(ii, jj, c, mv):
                if ii <= n and jj <= m and d + c < D[ii][jj]: D[ii][jj] = d + c; P[ii][jj] = (i, j, mv)
            if i < n and j < m: go(i + 1, j + 1, 1 - _sim(an[i], tn[j]), "11")
            if i + 1 < n and j < m: go(i + 2, j + 1, 1.1 - _sim(an[i] + an[i + 1], tn[j]), "21")
            if i < n and j + 1 < m: go(i + 1, j + 2, 1.1 - _sim(an[i], tn[j] + tn[j + 1]), "12")
            if i < n: go(i + 1, j, 0.75, "10")
            if j < m: go(i, j + 1, 0.75, "01")
    out = [None] * m; i, j = n, m
    while i or j:
        pi, pj, mv = P[i][j]
        if mv == "11": out[pj] = (A[pi]["s"], A[pi]["e"])
        elif mv == "21": out[pj] = (A[pi]["s"], A[pi + 1]["e"])
        elif mv == "12":
            s, e = A[pi]["s"], A[pi]["e"]; k = len(T[pj]) / (len(T[pj]) + len(T[pj + 1])); mid = s + (e - s) * k
            out[pj], out[pj + 1] = (s, mid), (mid, e)
        i, j = pi, pj
    # words with no ASR partner: share the time between their timed neighbours
    k = 0
    while k < m:
        if out[k] is not None: k += 1; continue
        k1 = k
        while k1 < m and out[k1] is None: k1 += 1
        s = out[k - 1][1] if k else (out[k1][0] if k1 < m else 0.0)
        e = out[k1][0] if k1 < m else s + 0.35 * (k1 - k)
        if e - s < 0.12 * (k1 - k):   # no gap: borrow from the previous word
            if k: ps, pe = out[k - 1]; s = ps + (pe - ps) * 0.5; out[k - 1] = (ps, s)
            e = max(e, s + 0.12 * (k1 - k))
        L = [len(T[x]) for x in range(k, k1)]; tot = sum(L); t = s
        for x, l in zip(range(k, k1), L): d = (e - s) * l / tot; out[x] = (t, t + d); t += d
        k = k1
    return [{"w": T[x], "s": round(out[x][0], 3), "e": round(out[x][1], 3)} for x in range(m)]


def align(video, txt):
    base = os.path.splitext(video)[0]; W = json.load(open(base + ".words.json"))
    words = align_words(W["words"], open(txt, encoding="utf-8").read(), W["lang"])
    json.dump({"lang": W["lang"], "words": words}, open(base + ".aligned.json", "w"), ensure_ascii=False, indent=0)
    print(base + ".aligned.json", len(words), "words"); return base + ".aligned.json"


# ------------------------------------------------------------------ face position (for punch-ins and the 9:16 crop)
def face_center(video, samples=12):
    try:
        import cv2
    except ImportError:
        print('  (pip install "opencv-python-headless<5" for face framing; assuming a centred speaker)'); return None
    if not hasattr(cv2, "CascadeClassifier"):
        print('  (OpenCV 5 has no Haar cascades: pip install "opencv-python-headless<5"; assuming a centred speaker)'); return None
    cap = cv2.VideoCapture(video); n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml"); xs, ys = [], []
    for k in range(samples):
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(n * (k + 0.5) / samples)); ok, fr = cap.read()
        if not ok: continue
        g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY); f = det.detectMultiScale(g, 1.1, 6, minSize=(g.shape[0] // 10, g.shape[0] // 10))
        if len(f): x, y, w, h = max(f, key=lambda r: r[2] * r[3]); xs.append((x + w / 2) / g.shape[1]); ys.append((y + h / 2) / g.shape[0])
    if not xs: print("  no face found: framing assumes a centred speaker"); return None
    xs.sort(); ys.sort(); return xs[len(xs) // 2], ys[len(ys) // 2]



# ------------------------------------------------------------------ voice activity (energy), for clean cut points
def vad(video, gap=0.4, hop=0.01):
    """Voiced regions [(start, end)] in seconds; pauses shorter than `gap` are kept inside a region."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32); n = int(16000 * hop); m = len(x) // n
    db = 20 * np.log10(np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-9)
    floor, loud = np.percentile(db, 10), np.percentile(db, 95)
    on = db > max(floor + 10, loud - 32)                      # adapts to the room: ≥10 dB over the noise floor
    on = np.convolve(on.astype(float), np.ones(5) / 5, "same") > 0.4   # ignore 1–2 frame blips
    regs, i = [], 0
    while i < m:
        if on[i]:
            j = i
            while j < m and on[j]: j += 1
            regs.append([i * hop, j * hop]); i = j
        else: i += 1
    merged = []
    for r in regs:
        if merged and r[0] - merged[-1][1] <= gap: merged[-1][1] = r[1]
        else: merged.append(r)
    return [(a, b) for a, b in merged if b - a >= 0.12]

# ------------------------------------------------------------------ plan the edit
def plan(video, lang, project=None, gap=0.4, keep=0.12, punch=1.12, keywords=(), accent="#FFD23F", name=None, title=None,
         music=None, music_volume=0.10, fillers=True):
    base = os.path.splitext(video)[0]
    src = base + ".aligned.json" if os.path.exists(base + ".aligned.json") else base + ".words.json"
    if src.endswith(".words.json"): print("  WARNING: no aligned.json: captions will use the DRAFT transcript (check its spelling!)")
    words = json.load(open(src))["words"]; total = dur(video)
    fl = {_norm(f, lang) for f in (FILLERS["bn" if lang == "bn" else "en"] if fillers else set())}
    fill = [w for w in words if _norm(w["w"], lang) in fl]; words = [w for w in words if _norm(w["w"], lang) not in fl]
    # cut points come from the AUDIO (Whisper word times smear across pauses): voiced regions, pauses > gap removed
    voiced = vad(video, gap)
    for f in fill:   # cut fillers out of the voiced regions
        nv = []
        for a_, b_ in voiced:
            if f["e"] <= a_ or f["s"] >= b_: nv.append((a_, b_)); continue
            if f["s"] - a_ > 0.15: nv.append((a_, f["s"]))
            if b_ - f["e"] > 0.15: nv.append((f["e"], b_))
        voiced = nv
    pad_in, pad_out = min(0.08, keep), keep
    segs = []
    for a_, b_ in voiced:
        a2, b2 = max(0.0, a_ - pad_in), min(total, b_ + pad_out)
        if segs and a2 <= segs[-1][1]: segs[-1] = (segs[-1][0], b2)
        elif b2 - a2 >= 0.25: segs.append((a2, b2))
    fc = face_center(video); fx, fy = (fc if fc else (0.5, 0.42))
    kwn = {_norm(k, lang) for k in keywords}
    # every spoken (non-filler) word belongs to a clip: if its ASR time fell inside a removed pause, it goes to the nearest clip
    def home(w):
        mid = (w["s"] + w["e"]) / 2
        return min(range(len(segs)), key=lambda k: 0 if segs[k][0] <= mid < segs[k][1] else min(abs(mid - segs[k][0]), abs(mid - segs[k][1])))
    owner = [home(w) for w in words]
    clips, out_words, t_out = [], [], 0.0
    for si, (a_, b_) in enumerate(segs):
        sw = [w for w, o in zip(words, owner) if o == si]
        clip = {"src": os.path.relpath(os.path.abspath(video), ROOT), "in": round(a_, 3), "out": round(b_, 3)}
        if punch and punch > 1:
            hit = any(_norm(w["w"], lang) in kwn for w in sw)
            sc = (punch + 0.08) if hit else (punch if len(clips) % 2 else 1.0)
            if sc > 1: clip["punch"] = {"scale": round(sc, 3), "x": round(fx, 3), "y": round(fy, 3)}
        clips.append(clip)
        prev_e = a_
        for w in sw:   # clamp into the clip and keep words in order
            s0 = min(max(w["s"], a_, prev_e), b_ - 0.05); e0 = min(max(w["e"], s0 + 0.08), b_); prev_e = s0 + 0.04
            out_words.append({"w": w["w"], "s": round(t_out + s0 - a_, 3), "e": round(t_out + e0 - a_, 3)})
        t_out += b_ - a_
    project = project or os.path.join("projects", "talk-" + re.sub(r"[^a-z0-9]+", "-", os.path.basename(base).lower()).strip("-"))
    pdir = project if os.path.isabs(project) else os.path.join(ROOT, project); os.makedirs(pdir, exist_ok=True)
    lt = {"name": name, "title": title, "at": 0.6, "dur": 4.0} if name else None
    cap = {asp: captions.make_ass(out_words, os.path.join(pdir, f"captions_{asp}.ass"), lang, asp, accent, keywords, lower_third=lt) for asp in ("16x9", "9x16")}
    json.dump(out_words, open(os.path.join(pdir, "captions_words.json"), "w"), ensure_ascii=False, indent=0)
    srt = os.path.join(pdir, "captions.srt"); from edit import srt_time
    open(srt, "w", encoding="utf-8").write("\n".join(f"{i + 1}\n{srt_time(g[0]['s'])} --> {srt_time(g[-1]['e'])}\n{' '.join(w['w'] for w in g)}\n"
                                                    for i, g in enumerate(captions.groups(out_words, lang, "16x9"))))
    spec = {"output": os.path.relpath(os.path.join(pdir, "out", os.path.basename(base) + "_edit.mp4"), ROOT), "fps": 30, "size": [1920, 1080],
            "clips": clips, "transitions": "cut", "captions": {k: os.path.relpath(v, ROOT) for k, v in cap.items()},
            "voice_polish": "light", "color": "clean", "lang": lang, "srt": os.path.relpath(srt, ROOT), "loudness": -16, "exports": ["9x16"], "reframe": {"x": round(fx, 3)}}
    if music: spec.update({"music": music, "music_volume": music_volume, "duck": True})
    ep = os.path.join(pdir, "edit.json"); json.dump(spec, open(ep, "w"), ensure_ascii=False, indent=1)
    cut = total - t_out
    print(f"{ep}\n  {len(clips)} clips, {t_out:.1f}s from {total:.1f}s (cut {cut:.1f}s of pauses/fillers), face at x={fx:.2f}")
    print("  captions text (show Rakib before rendering):"); print("   ", " ".join(w["w"] for w in out_words)[:600])
    return ep


def main(a):
    if not a or a[0] in ("-h", "--help"): print(__doc__); return
    opt = lambda k, d=None: (a[a.index(k) + 1] if k in a else d)
    if a[0] == "transcribe": transcribe(a[1], opt("--lang", "en"))
    elif a[0] == "align": align(a[1], a[2])
    elif a[0] == "plan":
        plan(a[1], opt("--lang", "en"), opt("--project"), float(opt("--gap", 0.4)), float(opt("--keep", 0.12)), float(opt("--punch", 1.12)),
             [k.strip() for k in opt("--keywords", "").split(",") if k.strip()], opt("--accent", "#FFD23F"), opt("--name"), opt("--title"),
             opt("--music"), float(opt("--music-volume", 0.10)), "--no-fillers" not in a)
    else: print(__doc__)

if __name__ == "__main__": main(sys.argv[1:])
