"""Procedural sound effects for toon scenes (no samples needed). build_track(events, dur) -> stereo float32 at 48 kHz."""
import numpy as np

SR = 48000
_rng = np.random.default_rng(11)


def _env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    return np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-t / max(d, 1e-4))


def _noise(n): return _rng.standard_normal(n)


def _bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def _sweep(f0, f1, dur, shape="exp"):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur) if shape == "exp" else f0 + (f1 - f0) * t / dur
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def pop():
    s = _sweep(380, 1100, 0.07) * _env(int(0.07 * SR), 0.002, 0.03)
    return np.concatenate([s, np.zeros(int(0.02 * SR))]) * 0.55


def tick():
    n = int(0.05 * SR); return np.sin(2 * np.pi * 1800 * np.arange(n) / SR) * _env(n, 0.001, 0.012) * 0.3


def whoosh(dur=0.45):
    n = int(dur * SR); t = np.arange(n) / SR
    x = _noise(n); out = np.zeros(n); seg = 1024
    for i in range(0, n, seg):   # moving band-pass
        p = i / n; c = 300 + 2600 * np.sin(np.pi * p)
        out[i:i + seg] = _bp(x[i:i + seg], c * 0.6, c * 1.6)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return out * env * 0.5


def swoosh(): return whoosh(0.3) * 0.8


def thud():
    n = int(0.35 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (90 * np.exp(-t * 8) + 45) * t) * _env(n, 0.002, 0.09) + _bp(_noise(n), 80, 800) * _env(n, 0.001, 0.03) * 0.4) * 0.8


def stamp(): return thud() * 1.1 + np.pad(_bp(_noise(int(0.08 * SR)), 1500, 6000) * _env(int(0.08 * SR), 0.001, 0.02) * 0.5, (0, int(0.27 * SR)))


def boing():
    n = int(0.4 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(220 + 120 * np.sin(t * 40) * np.exp(-t * 5)) / SR) * _env(n, 0.003, 0.15) * 0.35


def ding():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1320 * t) + 0.5 * np.sin(2 * np.pi * 2640 * t) + 0.25 * np.sin(2 * np.pi * 3960 * t)) * _env(n, 0.002, 0.35) * 0.22


def shimmer():
    n = int(1.2 * SR); out = np.zeros(n)
    for i, f in enumerate([1568, 1976, 2349, 2637, 3136]):
        o = int(i * 0.07 * SR); m = n - o; t = np.arange(m) / SR
        out[o:] += np.sin(2 * np.pi * f * t) * _env(m, 0.002, 0.3) * 0.08
    return out


def boom():
    n = int(1.4 * SR); t = np.arange(n) / SR
    crack = _bp(_noise(n), 200, 5000) * _env(n, 0.001, 0.06)
    low = np.sin(2 * np.pi * (70 * np.exp(-t * 3) + 30) * t) * _env(n, 0.003, 0.35)
    crackle = np.zeros(n)
    for _ in range(40):
        p = int((0.15 + _rng.random() * 0.9) * SR); m = int(0.012 * SR)
        if p + m < n: crackle[p:p + m] += _noise(m) * _env(m, 0.0005, 0.003) * 0.5
    return (crack * 0.5 + low * 0.7 + _bp(crackle, 2000, 9000)) * 0.6


def confetti():
    n = int(0.9 * SR); out = np.zeros(n)
    for _ in range(14):
        p = int(_rng.random() * 0.6 * SR); m = int(0.03 * SR)
        out[p:p + m] += _bp(_noise(m), 2500, 8000) * _env(m, 0.001, 0.01)
    return out * 0.4 + np.pad(pop() * 0.6, (0, max(0, n - len(pop()))))[:n]


def crowd(dur=2.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = _bp(_noise(n), 300, 3000)
    env = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.8, 0, 1) * (0.8 + 0.2 * np.sin(t * 9))
    return x * env * 0.35


LIB = {"pop": pop, "tick": tick, "whoosh": whoosh, "swoosh": swoosh, "thud": thud, "stamp": stamp, "boing": boing, "ding": ding,
       "shimmer": shimmer, "boom": boom, "confetti": confetti, "crowd": crowd}
_cache = {}


def build_track(events, dur):
    n = int(dur * SR) + SR; L = np.zeros(n); R = np.zeros(n)
    for e in events:
        f = LIB.get(e["type"])
        if not f: continue
        if e["type"] not in _cache: _cache[e["type"]] = f()
        s = _cache[e["type"]] * e.get("vol", 1); i = int(e["t"] * SR)
        if i < 0 or i >= n: continue
        m = min(len(s), n - i); pan = e.get("pan", 0.5)
        L[i:i + m] += s[:m] * (1 - pan) * 1.4; R[i:i + m] += s[:m] * pan * 1.4
    mx = max(1e-6, np.abs(np.stack([L, R])).max())
    if mx > 0.95: L, R = L / mx * 0.95, R / mx * 0.95
    return np.stack([L, R], 1)[:int(dur * SR)].astype(np.float32)
