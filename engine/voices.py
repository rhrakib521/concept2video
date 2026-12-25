"""Voice backends for concept2video.

  voice "chirp:Sadaltager" / "chirp:Rasalgethi" → Google Chirp 3 HD (English house narrator since 2026-12-08)
  voice "eleven:<voice_id>"                   → ElevenLabs (paid credits; only when Rakib names it)
  voice "af_heart" / "am_michael" / ...      → Kokoro preset voice
  voice "clone:<name>"                        → zero-shot clone from voices/<name>/ (ZipVoice)

A clone profile is a folder voices/<name>/ holding
  ref.wav        8–20 s of clean speech, 24 kHz mono (prepared by `c2v.py voice-add`)
  profile.json   {"ref_text": "...exact words in ref.wav...", "num_steps": 8, "speed": 1.0}

Every cloned line is checked with speech recognition; if words go missing it is regenerated.
"""
import os, tempfile, subprocess, re, json, hashlib, difflib, shutil
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000
VOICES = os.path.join(ROOT, "voices")
M = os.path.join(ROOT, "models")


def defaults():
    p = os.path.join(ROOT, "config.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}


def indicf5_python():
    """Python that has torch + IndicF5: the configured venv (cloud container), else the one inside this folder (his PC)."""
    p = defaults().get("indicf5_python") or os.path.expanduser("~/indicf5-venv/bin/python")
    here = os.path.join(ROOT, "vendor", "indicf5-venv", "Scripts", "python.exe")
    return here if not os.path.exists(p) and os.path.exists(here) else p


def indicf5_env():
    """Windows only: Bangla text goes through the pipe as UTF-8, and the model stays in models/hf on his D drive."""
    return {**os.environ, "PYTHONUTF8": "1", "HF_HUB_CACHE": os.path.join(M, "hf"), "HF_HUB_DISABLE_SYMLINKS_WARNING": "1"} if os.name == "nt" else None


# ------------------------------------------------------------------ speech recognition
_asr = {}
def transcribe(audio, sr=SR, model="base.en"):
    import sherpa_onnx as s
    if model not in _asr:
        D = os.path.join(M, f"sherpa-onnx-whisper-{model}/")
        _asr[model] = s.OfflineRecognizer.from_whisper(encoder=D + f"{model}-encoder.int8.onnx", decoder=D + f"{model}-decoder.int8.onnx",
                                                       tokens=D + f"{model}-tokens.txt", num_threads=2)
    if isinstance(audio, str): audio, sr = sf.read(audio, dtype="float32")
    if audio.ndim > 1: audio = audio.mean(1)
    st = _asr[model].create_stream(); st.accept_waveform(sr, audio.astype(np.float32)); _asr[model].decode_stream(st)
    return st.result.text.strip()


_NUM = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10"}
def _words(t):
    t = t.lower().replace("’", "'")
    t = re.sub(r"[^a-z0-9' ]+", " ", t)
    return [_NUM.get(w, w) for w in t.split()]

def _aliases():
    """config.json "brands": {"MITA": {"say": "Mita", "heard": ["meta", "meter", "mita", "meeta"]}} → every form counts as the brand."""
    out = {}
    for brand, v in (defaults().get("brands") or {}).items():
        for w in [brand, v.get("say", brand), *v.get("heard", [])]: out[w.lower()] = brand.lower()
    return out
_ALIAS = None
_NUMW = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million".split())


def match_score(expected, heard):
    """0..1 word-sequence similarity, tolerant of punctuation/casing and brand-name spellings."""
    global _ALIAS
    if _ALIAS is None: _ALIAS = _aliases()
    a, b = [_ALIAS.get(w, w) for w in _words(expected)], [_ALIAS.get(w, w) for w in _words(heard)]
    # numbers: "sixteen sixty-one" vs "1661" are the same speech — compare without number words/digits
    a = [w for w in a if not any(ch.isdigit() for ch in w) and w not in _NUMW]; b = [w for w in b if not any(ch.isdigit() for ch in w) and w not in _NUMW]
    if not a: return 1.0
    return difflib.SequenceMatcher(None, a, b).ratio()


def trim(a, thr=0.012, pre=0.03, post=0.06):
    nz = np.where(np.abs(a) > thr)[0]
    return a[max(0, nz[0] - int(pre * SR)): nz[-1] + int(post * SR)] if len(nz) else a


# ------------------------------------------------------------------ backends
class Kokoro:
    def __init__(self, voice, speed=1.0, lang="en-us"):
        from kokoro_onnx import Kokoro as K
        self.k = K(os.path.join(M, "kokoro-v1.0.onnx"), os.path.join(M, "voices-v1.0.bin"))
        self.voice, self.speed, self.lang = voice, speed, lang
        self.key = f"kokoro|{voice}|{speed}|{lang}"

    def say(self, text):
        a, sr = self.k.create(text, voice=self.voice, speed=self.speed, lang=self.lang)
        return trim(a, 0.01, 0.025, 0.05)


class Clone:
    def __init__(self, name, speed=None):
        import sherpa_onnx as s
        self.s = s
        d = os.path.join(VOICES, name); self.name = name
        if not os.path.exists(os.path.join(d, "profile.json")):
            raise SystemExit(f"voice profile '{name}' not found in {d}. Create it: c2v.py voice-add {name} <recording> [--text \"...\"]")
        self.prof = json.load(open(os.path.join(d, "profile.json")))
        self.ref, sr = sf.read(os.path.join(d, "ref.wav"), dtype="float32"); assert sr == SR
        # profile "ref_tempo": speak the reference faster (pitch kept) so the model itself talks at that pace —
        # cleaner than speeding up the generated voice afterwards
        rt = self.prof.get("ref_tempo", 1.0)
        if rt != 1.0:
            with tempfile.TemporaryDirectory() as td:
                i, o = os.path.join(td, "i.wav"), os.path.join(td, "o.wav"); sf.write(i, self.ref, SR)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af", f"aresample=48000,rubberband=tempo={rt}:formant=preserved:transients=smooth:window=long:smoothing=on,aresample={SR}", "-ac", "1", o], check=True)
                self.ref, _ = sf.read(o, dtype="float32")
        self.speed = speed if speed is not None else self.prof.get("speed", 1.0)
        self.steps = self.prof.get("num_steps", 8)
        h = hashlib.sha1(self.ref.tobytes() + self.prof["ref_text"].encode()).hexdigest()[:10]
        # optional second pass that rebuilds the clone out of the speaker's own recording (profile "en_polish": "knn")
        self.polish = VoiceConvert(name) if self.prof.get("en_polish") == "knn" else None
        # optional studio finish (profile "post": {"clean": true, "tempo": 1.25}); voices without "post" stay raw
        self.post = self.prof.get("post")
        self.key = f"clone|{name}|{h}|{self.steps}|{self.speed}" + (f"|{self.polish.key}" if self.polish else "") + (f"|post{json.dumps(self.post, sort_keys=True)}" if self.post else "")
        D = os.path.join(M, "sherpa-onnx-zipvoice-distill-int8-zh-en-emilia/")
        DF = os.path.join(M, "sherpa-onnx-zipvoice-distill-zh-en-emilia/")
        lex = D + "lexicon.txt," + os.path.join(M, "lexicon-en-us.txt")
        if self.prof.get("model") == "fp32" and os.path.exists(DF + "fm_decoder.onnx"):
            # full-precision model: less buzz/grain than int8
            zc = s.OfflineTtsZipvoiceModelConfig(tokens=DF + "tokens.txt", encoder=DF + "text_encoder.onnx", decoder=DF + "fm_decoder.onnx",
                vocoder=os.path.join(M, "vocos_24khz.onnx"), data_dir=DF + "espeak-ng-data", lexicon=lex)
            self.key += "|fp32"
        else:
            zc = s.OfflineTtsZipvoiceModelConfig(tokens=D + "tokens.txt", encoder=D + "encoder.int8.onnx", decoder=D + "decoder.int8.onnx",
                vocoder=os.path.join(M, "vocos_24khz.onnx"), data_dir=D + "espeak-ng-data", lexicon=lex)
        cfg = s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(zipvoice=zc, num_threads=2, provider="cpu"))
        assert cfg.validate(); self.tts = s.OfflineTts(cfg)
        self._spk = None

    def similarity(self, a):
        """cosine similarity of a take to the speaker's whole raw recording (CAM++ embedding); 0 if the model is absent."""
        import sherpa_onnx as s
        mp = os.path.join(M, "spk.onnx")
        if not os.path.exists(mp): return 0.0
        if self._spk is None:
            self._ex = s.SpeakerEmbeddingExtractor(s.SpeakerEmbeddingExtractorConfig(model=mp, num_threads=2))
            srcs = [f for f in source_files(self.name) if "_bn" not in f] or [os.path.join(VOICES, self.name, "ref.wav")]
            with tempfile.TemporaryDirectory() as td:
                w = os.path.join(td, "s.wav"); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", srcs[0], "-ac", "1", "-ar", str(SR), w], check=True)
                full, _ = sf.read(w, dtype="float32")
            self._spk = self._emb(full)
        return float(self._spk @ self._emb(a))

    def _emb(self, a):
        st = self._ex.create_stream(); st.accept_waveform(SR, a.astype(np.float32)); st.input_finished()
        e = np.array(self._ex.compute(st)); return e / (np.linalg.norm(e) + 1e-9)

    def _gen(self, text, steps, speed):
        g = self.s.GenerationConfig()
        g.reference_audio = self.ref.tolist(); g.reference_sample_rate = SR; g.reference_text = self.prof["ref_text"]
        g.num_steps = steps; g.speed = speed; g.extra = {"min_char_in_sentence": "10"}
        r = self.tts.generate(text, g)
        a = np.array(r.samples, np.float32)
        if r.sample_rate != SR:
            import scipy.signal as ss; a = ss.resample_poly(a, SR, r.sample_rate).astype(np.float32)
        return trim(a)

    def finish(self, a):
        """Smooth studio finish (no gate, no neural denoiser — those caused the 'electrical' edge):
        level, gentle FFT de-noise, warmth +1.5 dB @180 Hz, tame harshness -2.5 dB @3.3 kHz and sizzle -3 dB @6.8 kHz,
        soft low-pass 10.5 kHz, gentle compression, a touch of small-room air. Optional "tempo" uses high-quality rubberband."""
        import scipy.signal as ss
        p = self.post; a = np.asarray(a, np.float32); a = a / max(1e-6, float(np.abs(a).max())) * 0.7
        chain = ["aresample=48000", "highpass=f=75:poles=2"]
        if p.get("clean", True): chain.append("afftdn=nf=-45:nr=8:tn=1")
        if p.get("tempo", 1.0) != 1.0: chain.append(f"rubberband=tempo={p['tempo']}:formant=preserved:transients=smooth:window=long:smoothing=on")
        chain += ["equalizer=f=180:t=q:w=0.9:g=1.5", "equalizer=f=3300:t=q:w=1.2:g=-2.5", "equalizer=f=6800:t=q:w=1.5:g=-3",
                  "lowpass=f=10500:poles=2", "acompressor=threshold=-22dB:ratio=2:attack=15:release=180:knee=6", f"aresample={SR}"]
        with tempfile.TemporaryDirectory() as td:
            i, o = os.path.join(td, "i.wav"), os.path.join(td, "o.wav"); sf.write(i, a, SR)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af", ",".join(chain), o], check=True)
            b, _ = sf.read(o, dtype="float32")
        if p.get("room", 0.07):
            rng = np.random.default_rng(1); n = int(0.28 * SR); t = np.arange(n) / SR
            ir = rng.standard_normal(n) * np.exp(-t / 0.06); ir = ss.lfilter(*ss.butter(2, 5000 / (SR / 2)), ir); ir[0] = 0
            w = ss.fftconvolve(b, ir)[:len(b)]; b = b + p.get("room", 0.07) * w / (np.abs(w).max() + 1e-9) * np.abs(b).max()
        b = (b / max(1e-6, float(np.abs(b).max())) * 0.89).astype(np.float32)
        return trim(b, 0.01, 0.03, 0.06)

    def say(self, text, verbose=True):
        """Original behaviour (the version Rakib approved): up to 3 attempts, keep the first whose words come through intact."""
        if self.post: return self._say_post(text, verbose)
        best = None
        for steps, sp in ((self.steps, self.speed), (self.steps + 4, self.speed), (max(4, self.steps - 2), self.speed * 0.96)):
            a = self._gen(text, steps, sp)
            heard = transcribe(a, model="tiny.en"); sc = match_score(text, heard)
            if best is None or sc > best[0]: best = (sc, a, heard)
            if sc >= 0.86: break
        if verbose and best[0] < 0.86:
            print(f"    ! low match ({best[0]:.2f}) for: {text!r}\n      heard: {best[2]!r}")
        if self.polish: return trim(self.polish(best[1], SR))
        return best[1]

    def _say_post(self, text, verbose=True):
        """Finished voice: several takes, each checked AFTER cleaning/speed-up with the larger Whisper; keep the clearest."""
        best = None
        for steps in (self.steps, self.steps + 8, max(8, self.steps - 4), self.steps + 4, self.steps + 12, self.steps - 2):
            a = self.finish(self._gen(text, steps, self.speed))
            heard = transcribe(a, model="base.en"); sc = match_score(text, heard)
            if best is None or sc > best[0]: best = (sc, a, heard)
            if sc >= 0.95: break
        if verbose and best[0] < 0.9:
            print(f"    ! low match ({best[0]:.2f}) for: {text!r}\n      heard: {best[2]!r}")
        return best[1]


# ------------------------------------------------------------------ voice conversion (kNN-VC, Baas/van Niekerk/Kamper 2023, MIT)
# Rebuilds any speech out of frames of the speaker's own recording (voices/<name>/source.*): their timbre, their pitch range.
_knn = None
def _knn_model():
    global _knn
    if _knn is None:
        import sys, torch
        torch.set_num_threads(max(1, os.cpu_count() or 2))
        hub = os.path.expanduser("~/.cache/torch/hub/checkpoints"); os.makedirs(hub, exist_ok=True)
        for f in ("WavLM-Large.pt", "prematch_g_02500000.pt"):
            dst = os.path.join(hub, f)
            if not os.path.exists(dst): os.symlink(os.path.join(M, "knnvc", f), dst)
        sys.path.insert(0, os.path.join(ROOT, "vendor", "knn-vc"))
        from hubconf import knn_vc
        _knn = knn_vc(pretrained=True, prematched=True, device="cpu")
    return _knn


_SRC = re.compile(r"^source(_[a-z]+)?\.(m4a|mp3|wav|ogg|flac|aac|opus|webm|mp4)$")
def source_files(name):
    d = os.path.join(VOICES, name)
    return [os.path.join(d, f) for f in sorted(os.listdir(d)) if _SRC.match(f)] if os.path.isdir(d) else []


class VoiceConvert:
    def __init__(self, name, topk=4):
        import torch
        self.torch, self.topk = torch, topk
        d = os.path.join(VOICES, name)
        srcs = source_files(name)   # every raw recording of the speaker (English source.*, Bangla source_bn.*, …)
        if not srcs: raise SystemExit(f"voice '{name}' has no source recording (voices/{name}/source*.*) — needed for conversion")
        parts = []
        with tempfile.TemporaryDirectory() as td:
            for i, src in enumerate(srcs):
                w = os.path.join(td, f"s{i}.wav")
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "16000", w], check=True)
                parts.append(sf.read(w, dtype="float32")[0])
        a = np.concatenate(parts)
        h = hashlib.sha1(a.tobytes()).hexdigest()[:10]; self.key = f"knn{topk}|{h}"
        cache = os.path.join(d, f"knn_ms_{h}.pt")
        if os.path.exists(cache): self.ms = torch.load(cache)
        else:
            x = torch.from_numpy(a)[None]; step = 160000   # 10 s chunks keep WavLM memory small
            self.ms = _knn_model().get_matching_set([x[:, i:i + step] for i in range(0, x.shape[1], step) if x.shape[1] - i > 8000], vad_trigger_level=0)
            torch.save(self.ms, cache)

    def __call__(self, a, sr):
        import torchaudio.functional as AF, scipy.signal as ss
        vc = _knn_model(); x = AF.resample(self.torch.from_numpy(np.ascontiguousarray(a, np.float32))[None], sr, 16000)
        with self.torch.inference_mode():
            out = vc.match(vc.get_features(x, vad_trigger_level=0), self.ms, topk=self.topk).numpy()
        return ss.resample_poly(out, 3, 2).astype(np.float32)     # 16 → 24 kHz


class BanglaClone:
    """Bangla text → Bangla speech (Coqui VITS bn) → converted into the speaker's own voice."""
    def __init__(self, name, speed=None):
        import sherpa_onnx as s
        prof = json.load(open(os.path.join(VOICES, name, "profile.json")))
        self.speed = speed if speed is not None else prof.get("bn_speed", 0.95)
        D = os.path.join(M, "vits-coqui-bn-custom_female/")
        self.tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(
            vits=s.OfflineTtsVitsModelConfig(model=D + "model.onnx", tokens=D + "tokens.txt"), num_threads=2)))
        self.vc = VoiceConvert(name)
        self.key = f"bn|{name}|{self.vc.key}|{self.speed}"

    def say(self, text):
        r = self.tts.generate(text, sid=0, speed=self.speed)
        return trim(self.vc(np.array(r.samples, np.float32), r.sample_rate))


# ------------------------------------------------------------------ ElevenLabs (highest fidelity; English + Bangla from one cloned voice)
# The API key is never stored here: add it as a *network secret* on the cloud environment for host api.elevenlabs.io
# (header "xi-api-key", no prefix). The session proxy attaches it to requests; code only sends unauthenticated calls.
EL_HOST = "https://api.elevenlabs.io"

def _env_key(name="ELEVENLABS_API_KEY"):
    """Read a key from <root>/.env without ever printing it."""
    try:
        for path in (os.path.join(ROOT, ".env"), "/home/user/elevenlabs.env"):
            if not os.path.exists(path): continue
            for line in open(path):
                k, _, v = line.strip().partition("=")
                if k == name and v.strip().strip("'\""): return v.strip().strip("'\"")
    except OSError: pass
    return None


def _el(method, path, body=None, files=None, accept="application/json", timeout=180):
    import urllib.request, uuid
    headers = {"Accept": accept}
    key = os.environ.get("ELEVENLABS_API_KEY") or _env_key()   # optional fallback: key in <root>/.env (never printed)
    if key: headers["xi-api-key"] = key
    data = None
    if files is not None:                               # multipart/form-data
        bd = uuid.uuid4().hex; parts = []
        for k, v in (body or {}).items():
            parts.append(f'--{bd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for k, (fname, blob, ctype) in files:
            parts.append(f'--{bd}\r\nContent-Disposition: form-data; name="{k}"; filename="{fname}"\r\nContent-Type: {ctype}\r\n\r\n'.encode() + blob + b"\r\n")
        data = b"".join(parts) + f"--{bd}--\r\n".encode(); headers["Content-Type"] = f"multipart/form-data; boundary={bd}"
    elif body is not None:
        data = json.dumps(body).encode(); headers["Content-Type"] = "application/json"
    req = urllib.request.Request(EL_HOST + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f"ElevenLabs {method} {path} → HTTP {e.code}: {e.read()[:400].decode(errors='replace')}")


def el_check():
    """True when this session can reach ElevenLabs with a key attached."""
    try: return isinstance(json.loads(_el("GET", "/v1/models", timeout=20)), list)   # /v1/user needs user_read; restricted keys lack it
    except BaseException as e: print("ElevenLabs not reachable:", e); return False


def el_instant_clone(name, label=None):
    """Create an Instant Voice Clone from every raw recording in voices/<name>/source*.* and store its voice_id."""
    files = []
    for src in source_files(name):
        with tempfile.TemporaryDirectory() as td:
            o = os.path.join(td, "s.mp3")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", o], check=True)
            files.append(("files", (os.path.basename(o).replace("s.mp3", os.path.splitext(os.path.basename(src))[0] + ".mp3"), open(o, "rb").read(), "audio/mpeg")))
    r = json.loads(_el("POST", "/v1/voices/add", {"name": label or f"{name} (concept2video)", "remove_background_noise": "false"}, files))
    p = os.path.join(VOICES, name, "profile.json"); prof = json.load(open(p))
    prof.setdefault("elevenlabs", {})["voice_id"] = r["voice_id"]; json.dump(prof, open(p, "w"), indent=2)
    return r["voice_id"]


class ElevenLabs:
    def __init__(self, voice_id, lang="en", model=None, settings=None):
        self.vid, self.lang = voice_id, ("bn" if lang.startswith("bn") else lang[:2])
        self.model = model or "eleven_v4"
        self.settings = {"stability": 0.5, "similarity_boost": 0.95, "style": 0.0, "use_speaker_boost": True, **(settings or {})}
        self.key = f"eleven|{self.vid}|{self.model}|{self.lang}|{json.dumps(self.settings, sort_keys=True)}"

    def say(self, text):
        body = {"text": text, "model_id": self.model, "language_code": self.lang, "voice_settings": self.settings}
        pcm = _el("POST", f"/v1/text-to-speech/{self.vid}?output_format=pcm_24000", body, accept="audio/*")
        return trim(np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768.0)


# ------------------------------------------------------------------ English house narrator: Google Chirp 3 HD (Rakib, 2026-12-08)
# voice "chirp:Sadaltager" -> en-US-Chirp3-HD-Sadaltager. Free for the first 1 million characters a month, then US$30 per million.
# Sign-in, first match wins (a key is never printed or written to a file):
#   1. GOOGLE_TTS_API_KEY in the environment or <root>/.env          -> header X-Goog-Api-Key
#   2. GOOGLE_APPLICATION_CREDENTIALS = a service-account JSON file  -> OAuth token (his PC: C:\Users\admin\tts-key.json)
#   3. neither (cloud session)                                        -> network secret on texttospeech.googleapis.com,
#                                                                        header X-Goog-Api-Key, no prefix
GTTS_HOST = "https://texttospeech.googleapis.com"
_gtoken = {}


def _der(b, i):
    """One DER element starting at b[i] -> (tag, content start, content end)."""
    tag, n = b[i], b[i + 1]; i += 2
    if n & 0x80: k = n & 0x7F; n = int.from_bytes(b[i:i + k], "big"); i += k
    return tag, i, i + n


def _der_ints(der):
    """INTEGERs inside the outer SEQUENCE. PKCS#8 wraps the RSA key in an OCTET STRING: step into it."""
    _, i, end = _der(der, 0); out = []
    while i < end:
        t, s, e = _der(der, i)
        if t == 0x04: return _der_ints(der[s:e])
        if t == 0x02: out.append(int.from_bytes(der[s:e], "big"))
        i = e
    return out


def _rs256(pem, msg):
    """RS256 (RSA PKCS#1 v1.5 + SHA-256) in plain Python, so Google sign-in needs no extra package on his PC."""
    import base64
    der = base64.b64decode("".join(l for l in pem.strip().splitlines() if not l.startswith("-----")))
    _, n, e, d = _der_ints(der)[:4]
    k = (n.bit_length() + 7) // 8
    t = bytes.fromhex("3031300d060960864801650304020105000420") + hashlib.sha256(msg).digest()   # DigestInfo(SHA-256)
    em = int.from_bytes(b"\x00\x01" + b"\xff" * (k - len(t) - 3) + b"\x00" + t, "big")
    sig = pow(em, d, n)
    if pow(sig, e, n) != em: raise SystemExit("could not read the service-account private key")
    return sig.to_bytes(k, "big")


def _sa_token(path):
    """OAuth access token from a service-account JSON key (cached until 5 minutes before it expires)."""
    import base64, time, urllib.request, urllib.parse
    hit = _gtoken.get(path)
    if hit and hit[1] > time.time() + 300: return hit[0]
    sa = json.load(open(path))
    if sa.get("type") != "service_account": raise SystemExit(f"{path} is not a service-account key (type={sa.get('type')})")
    b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=")
    now = int(time.time()); aud = sa.get("token_uri") or "https://oauth2.googleapis.com/token"
    claims = {"iss": sa["client_email"], "scope": "https://www.googleapis.com/auth/cloud-platform", "aud": aud, "iat": now, "exp": now + 3600}
    signing = b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode()) + b"." + b64(json.dumps(claims).encode())
    jwt = signing + b"." + b64(_rs256(sa["private_key"], signing))
    data = urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": jwt.decode()}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(aud, data=data, method="POST"), timeout=30) as r: tok = json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Google sign-in with {path} → HTTP {e.code}: {e.read()[:300].decode(errors='replace')}")
    _gtoken[path] = (tok["access_token"], now + int(tok.get("expires_in", 3600)))
    return tok["access_token"]


def _gauth():
    """(headers, how we signed in) for Google TTS, in the order listed above."""
    key = os.environ.get("GOOGLE_TTS_API_KEY") or _env_key("GOOGLE_TTS_API_KEY")
    if key: return {"X-Goog-Api-Key": key}, "API key (GOOGLE_TTS_API_KEY)"
    p = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if p and os.path.isfile(p): return {"Authorization": "Bearer " + _sa_token(p)}, f"service account ({os.path.basename(p)})"
    return {}, "network secret on texttospeech.googleapis.com" + (f" (GOOGLE_APPLICATION_CREDENTIALS file not found: {p})" if p else "")


def _gtts(method, path, body=None, timeout=120):
    import urllib.request
    h, how = _gauth()
    if body is not None: h["Content-Type"] = "application/json"
    req = urllib.request.Request(GTTS_HOST + path, data=None if body is None else json.dumps(body).encode(), headers=h, method=method)
    fix = ("\n  Signed in via: " + how + ".\n  His PC: GOOGLE_APPLICATION_CREDENTIALS = the service-account JSON (C:\\Users\\admin\\tts-key.json)."
           "\n  Cloud session: network secret on texttospeech.googleapis.com, header X-Goog-Api-Key, value = the Google API key, no prefix.")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        raw = e.read()[:4000].decode(errors="replace")
        try: err = json.loads(raw)["error"]; msg = f"{err.get('status')}: {err.get('message')}"
        except Exception: msg = raw[:300]
        raise SystemExit(f"Google TTS {method} {path} → HTTP {e.code} {msg}" + (fix if e.code in (401, 403) else ""))
    except urllib.error.URLError as e:
        raise SystemExit(f"Google TTS unreachable ({e.reason}); texttospeech.googleapis.com must be an allowed host." + fix)


def chirp_check(lang="en-US"):
    """True when this session can reach Google TTS and is signed in. Lists voices only: free, no characters billed."""
    try:
        n = len(_gtts("GET", f"/v1/voices?languageCode={lang}", timeout=30).get("voices", []))
        print(f"Chirp reachable: {n} {lang} voices, signed in via {_gauth()[1]}"); return True
    except BaseException as e: print("Chirp not reachable:", e); return False


_PAUSE_TAG = re.compile(r"\[pause(?: (short|long))?\]")                  # Chirp markup pause tags, usable inside a line's "say"
_BREAK = {"short": "300ms", None: "600ms", "long": "1200ms"}           # the same pauses as SSML <break> (used when a tone sets pitch/volume)


class Chirp:
    """Chirp has no emotion switch. A tone (config "chirp_tones") shapes delivery with speed, the ending mark, and SSML pitch/volume:
    {"excited": {"speed": 1.1, "end": "!", "pitch": "+2st", "volume": "+2dB"}}. Measured 2026-12-08: pitch, volume, rate and <break> all work."""
    supports_tone = True   # c2v prefixes "[excited]" etc.; _prep() strips it and applies the tone

    def __init__(self, voice, lang="en", speed=None, tones=None):
        d = defaults()
        loc = f"{lang[:2].lower()}-{lang[3:].upper()}" if "-" in lang else d.get("chirp_lang", "en-US")
        self.name = voice if "Chirp3-HD" in voice else f"{loc}-Chirp3-HD-{voice}"
        self.lang = "-".join(self.name.split("-")[:2])
        self.speed = float(speed if speed is not None else d.get("chirp_speed", 1.0))
        self.tones = {**(d.get("chirp_tones") or {}), **(tones or {})}   # a script's own "chirp_tones" override the house ones, tone by tone
        self.key = f"chirp|{self.name}|{self.speed}"

    def _prep(self, spoken):
        """'[question]Ready.' -> ('Ready?', speaking rate, {"pitch": .., "volume": ..}). Tone table: config "chirp_tones"."""
        m = re.match(r"^\[(\w+)\]", spoken)
        tone, text = (m.group(1), spoken[m.end():]) if m else (None, spoken)
        t = self.tones.get(tone, {}) if tone else {}
        if t.get("end"): text = re.sub(r"[.!?]+\s*$", "", text.rstrip()) + t["end"]
        pro = {k: str(t[k]) for k in ("pitch", "volume") if t.get(k)}
        return text.strip(), round(min(2.0, max(0.25, self.speed * float(t.get("speed", 1.0)))), 3), pro

    @staticmethod
    def _input(text, pro):
        """Plain text; "markup" when the line has [pause] tags; SSML when the tone sets pitch or volume (pause tags become <break>)."""
        if pro:
            import html
            x = _PAUSE_TAG.sub(lambda m: f'<break time="{_BREAK[m.group(1)]}"/>', html.escape(text, quote=False))
            return {"ssml": "<speak><prosody " + " ".join(f'{k}="{html.escape(v)}"' for k, v in pro.items()) + f">{x}</prosody></speak>"}
        return {"markup": text} if _PAUSE_TAG.search(text) else {"text": text}

    def cache_text(self, spoken):
        """What is really sent (tone applied): c2v keys its cache on this, so editing chirp_tones re-voices only the lines it changes."""
        text, rate, pro = self._prep(spoken)
        return f"{text}|{rate}" + (f"|{json.dumps(pro, sort_keys=True)}" if pro else "")

    def say(self, text):
        import base64, io
        text, rate, pro = self._prep(text)
        body = {"input": self._input(text, pro), "voice": {"languageCode": self.lang, "name": self.name},
                "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": SR, "speakingRate": rate}}
        a, sr = sf.read(io.BytesIO(base64.b64decode(_gtts("POST", "/v1/text:synthesize", body)["audioContent"])), dtype="float32")
        if a.ndim > 1: a = a.mean(axis=1)
        if sr != SR: a = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a).astype(np.float32)
        return trim(a)


# ------------------------------------------------------------------ Bangla narrator voices (not cloned): clear, natural male readers
# Azure neural (best Bangla pronunciation): key as a network secret on host *.tts.speech.microsoft.com,
# header "Ocp-Apim-Subscription-Key", no prefix. Region in config.json "azure_region" (e.g. "southeastasia").
class AzureTTS:
    def __init__(self, voice="bn-BD-PradeepNeural", rate="-4%", region=None):
        self.voice, self.rate = voice, rate
        self.region = region or defaults().get("azure_region", "southeastasia")
        self.lang = "-".join(voice.split("-")[:2])
        self.key = f"azure|{self.voice}|{self.rate}"

    def say(self, text):
        import urllib.request, html
        ssml = (f"<speak version='1.0' xml:lang='{self.lang}'><voice name='{self.voice}'>"
                f"<prosody rate='{self.rate}'>{html.escape(text)}</prosody></voice></speak>").encode()
        h = {"Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "raw-24khz-16bit-mono-pcm", "User-Agent": "concept2video"}
        if os.environ.get("AZURE_SPEECH_KEY"): h["Ocp-Apim-Subscription-Key"] = os.environ["AZURE_SPEECH_KEY"]
        req = urllib.request.Request(f"https://{self.region}.tts.speech.microsoft.com/cognitiveservices/v1", data=ssml, headers=h, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=120) as r: pcm = r.read()
        except urllib.error.HTTPError as e:
            raise SystemExit(f"Azure TTS → HTTP {e.code}: {e.read()[:300].decode(errors='replace')}")
        return trim(np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768.0)


def azure_check(region=None):
    try: AzureTTS(region=region).say("পরীক্ষা"); return True
    except BaseException as e: print("Azure TTS not reachable:", e); return False


class Mimic3Bangla:
    """Offline Bangla narrator: Mimic3 bn multi-speaker VITS, fed phonemes from our own Bangla letter-to-sound rules (bn_g2p)."""
    def __init__(self, sid=2, speed=0.94):
        import sherpa_onnx as s
        self.s, self.sid, self.speed = s, sid, speed
        D = os.path.join(M, "mimic3dl/vits-mimic3-bn-multi_low/")
        self.tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(
            model=D + "bn-multi_low.onnx", tokens=D + "tokens.txt", data_dir=D + "espeak-ng-data"), num_threads=2)))
        self.key = f"mimic3bn|{sid}|{speed}|g2p-" + hashlib.sha1(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "bn_g2p.py"), "rb").read()).hexdigest()[:10]   # pronunciation fixes regenerate audio

    def say(self, text):
        import bn_g2p
        g = self.s.GenerationConfig(); g.sid = self.sid; g.speed = self.speed
        g.phoneme_codepoints = [[ord(c) for c in line] for line in bn_g2p.sentence_ipa(text)]
        r = self.tts.generate("x", g); a = np.array(r.samples, np.float32)
        import scipy.signal as ss
        a = ss.resample_poly(a, 160, 147).astype(np.float32)   # 22050 → 24000
        # clarity only: tame the model's 3–4 kHz harshness a touch, roll off hiss above 9 kHz; pitch and timing untouched
        b, c = ss.iirpeak(3500 / 12000, 2.0); a = a - 0.25 * (ss.lfilter(b, c, a) - a)      # ≈ −2.5 dB dip at 3.5 kHz
        b, c = ss.butter(2, 9000 / 12000); a = ss.lfilter(b, c, a).astype(np.float32)
        return trim(a / max(1e-6, np.abs(a).max()) * 0.85)


class IndicF5:
    """Free local Bangla voice (ai4bharat IndicF5, MIT) cloned from voices/<ref>/ref.wav + ref.txt (exact words).
    Runs in a separate torch venv (config "indicf5_python") through engine/indicf5_worker.py --serve. CPU: ~1-3 min per line."""
    _proc = None
    supports_tone = True        # c2v prefixes "[excited]" etc. to the spoken text; say() strips it and applies the tone (config "indicf5_tones")
    def __init__(self, ref, speed=1.0):
        self.ref, self.speed = ref, speed
        d = os.path.join(VOICES, ref); self.wav, self.txt = os.path.join(d, "ref.wav"), os.path.join(d, "ref.txt")
        for f in (self.wav, self.txt):
            if not os.path.exists(f): raise SystemExit(f"IndicF5 reference missing: {f}. Voice clips are NOT in git: fetch them from Rakib's computer first (his local folder D:/E DRIVE/AI Video Editing/concept2video/voices/<name>/; START.md step 4: list_computer_folders, request_computer_folder, copy ref.wav + ref.txt). Do not use another voice.")
        self.py = indicf5_python()
        sig = hashlib.sha1(open(self.wav, "rb").read() + open(self.txt, "rb").read()).hexdigest()[:10]   # reference only; per-line text (incl. bn_say/bn_lo_forms/tone) goes into cache_text()
        self.key = f"indicf5|{ref}|{sig}|{speed}|g2p-" + hashlib.sha1(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "bn_g2p.py"), "rb").read()).hexdigest()[:10]

    def _worker(self):
        if IndicF5._proc is None or IndicF5._proc.poll() is not None:
            w = os.path.join(os.path.dirname(os.path.abspath(__file__)), "indicf5_worker.py")
            IndicF5._proc = subprocess.Popen([self.py, w, "--serve", "--ref", self.wav, "--ref-text", self.txt, "--speed", str(self.speed), "--nfe", str(defaults().get("indicf5_nfe", 32)), "--cfg", str(defaults().get("indicf5_cfg", 2.0))],
                                             stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1, env=indicf5_env())
        return IndicF5._proc

    def _prep(self, text):
        """Voice-only respellings from config "bn_say" (captions keep the real spelling). Longest keys first, so phrases beat words."""
        text = self._lo(self._say(text))
        return text

    def _lo(self, text):
        """Past-tense verbs written …ল are spoken …লো (বসল→বসলো, এল→এলো, গেল→গেলো). Only listed verb forms change, and only mid-sentence,
        so nouns (বল, ফল, কাল), imperatives at the start of a sentence (খেল!, বল!) and words that already end in ো or any vowel sign are untouched."""
        forms = defaults().get("bn_lo_forms") or []
        if not forms: return text
        amb = {"খেল"}                       # also a command ("খেল!"), so only converted mid-sentence
        end = r"(?![\u0981-\u0983\u09be-\u09cc\u09d7\u09cd\u0980-\u09FF])"
        alt = lambda fs: "|".join(re.escape(f) for f in sorted(fs, key=len, reverse=True))
        text = re.sub(r"(?<![\u0980-\u09FF])(" + alt([f for f in forms if f not in amb]) + ")" + end, lambda x: x.group(1) + "\u09cb", text)
        return re.sub(r"(?<=\S\s)(?<![\u0980-\u09FF])(" + alt(amb & set(forms)) + ")" + end, lambda x: x.group(1) + "\u09cb", text) if amb & set(forms) else text

    def _say(self, text):
        m = defaults().get("bn_say") or {}
        if not m: return text
        return re.sub("(?:" + "|".join(re.escape(k_) for k_ in sorted(m, key=len, reverse=True)) + ")(?![\u0981-\u0983\u09be-\u09cc\u09d7])", lambda x: m[x.group(0)], text)   # one pass: replaced text is never re-scanned

    def _parse(self, text):
        m = re.match(r"^\[(\w+)\]", text)
        return (m.group(1), text[m.end():]) if m else (None, text)

    def _ref_for(self, tone):
        """Emotion reference: config "indicf5_refs" {tone: voice-folder}. Falls back to the calm base reference when there is no clip for the tone."""
        name = (defaults().get("indicf5_refs") or {}).get(tone) if tone else None
        if name:
            d = os.path.join(VOICES, name); wav, txt = os.path.join(d, "ref.wav"), os.path.join(d, "ref.txt")
            if os.path.exists(wav) and os.path.exists(txt):
                return wav, open(txt, encoding="utf-8").read().strip(), f"{name}:" + hashlib.sha1(open(wav, "rb").read() + open(txt, "rb").read()).hexdigest()[:8]
        return self.wav, None, None

    def cache_text(self, spoken):
        """What this line will really be sent as (tone, reference, speed and respellings applied): c2v keys its cache on this, so editing bn_say/bn_lo_forms only re-voices the lines it changes."""
        tone, _ = self._parse(spoken); text, speed = self._tone(spoken); _, _, rid = self._ref_for(tone)
        return (f"ref={rid}|" if rid else "") + f"{speed:.3f}|" + self._prep(text)

    def _tone(self, text):
        """'[excited]…।' -> ('…!', speed). Tone table in config "indicf5_tones": {tone: {"speed": multiplier, "end": "!"|"?"|"."}}.
        When the tone has its own recorded reference clip, the clip carries the mood; its speed is set so that every clip speaks at the same pace as the calm one."""
        tone, text = self._parse(text)
        t = (defaults().get("indicf5_tones") or {}).get(tone, {}) if tone else {}
        if t.get("end"): text = re.sub(r"[।.!?]+\s*$", "", text.rstrip()) + t["end"]
        rw, rt, rid = self._ref_for(tone)
        if rid: return text, round(self.speed * self._pace(self.wav, open(self.txt, encoding="utf-8").read().strip()) / self._pace(rw, rt), 3)   # keep the house pace: he speaks faster in some clips than in the calm one
        return text, self.speed * float(t.get("speed", 1.0))

    @staticmethod
    def _pace(wav, txt):
        """Text bytes per second of a reference clip (IndicF5 sizes a new line from exactly this ratio)."""
        import soundfile as sf
        return len(txt.encode("utf-8")) / sf.info(wav).duration

    def say(self, text):
        tone, _ = self._parse(text); text, speed = self._tone(text)
        text = self._prep(text); rw, rt, _ = self._ref_for(tone)
        with tempfile.TemporaryDirectory() as td:
            o = os.path.join(td, "o.wav"); p = self._worker()
            job = {"text": text, "out": o, "speed": round(speed, 3)}
            if rt: job.update({"ref": rw, "ref_text": rt})
            p.stdin.write(json.dumps(job, ensure_ascii=False) + "\n"); p.stdin.flush()
            while True:     # skip model log lines until our JSON reply
                line = p.stdout.readline()
                if not line: raise SystemExit("IndicF5 worker stopped; run it by hand to see the error")
                if line.startswith("{"): break
            a, sr = sf.read(o, dtype="float32")
        if sr != SR: import scipy.signal as ss; a = ss.resample_poly(a, SR, sr).astype(np.float32)
        return trim((a / max(1e-6, float(np.abs(a).max())) * 0.89).astype(np.float32))


def add_ref(name, audio, text, tone=None):
    """Register an emotion/reference clip: voices/<name>/ref.wav (mono 24 kHz, silence trimmed) + ref.txt (the exact words). With tone, also sets config "indicf5_refs"[tone]."""
    d = os.path.join(VOICES, name); os.makedirs(d, exist_ok=True)
    out = os.path.join(d, "ref.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", audio, "-ac", "1", "-ar", "24000", "-af",
                    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse", out], check=True)
    a, sr = sf.read(out, dtype="float32"); peak = float(np.abs(a).max()); dur = len(a) / sr
    if peak > 0.98: sf.write(out, a * (0.95 / peak), sr)
    open(os.path.join(d, "ref.txt"), "w", encoding="utf-8").write(text.strip())
    if tone:
        p = os.path.join(ROOT, "config.json"); c = json.load(open(p)); c.setdefault("indicf5_refs", {})[tone] = name
        json.dump(c, open(p, "w"), indent=2, ensure_ascii=False)
    return {"name": name, "seconds": round(dur, 2), "peak": round(peak, 3), "clipped": peak > 0.98, "tone": tone,
            "warnings": (["longer than 12 s: IndicF5 works best with 6-10 s"] if dur > 12 else []) + (["shorter than 4 s"] if dur < 4 else []) + (["very quiet"] if peak < 0.1 else [])}


def bangla_backend(cfg):
    spec = cfg.get("bn_voice") or defaults().get("bn_voice") or "azure:bn-BD-PradeepNeural"
    kind, _, arg = spec.partition(":")
    if kind == "azure":
        if azure_check(): return AzureTTS(arg or "bn-BD-PradeepNeural")
        fb = defaults().get("bn_voice_offline")
        if not fb: raise SystemExit("Azure unreachable and no offline Bangla voice (bn_voice_offline) is configured")
        print(f"  → Azure unreachable; using the offline Bangla voice {fb}"); return bangla_backend({**cfg, "bn_voice": fb})
    if kind == "eleven":
        if os.environ.get("C2V_OFFLINE") or el_check(): return ElevenLabs(arg, "bn", cfg.get("eleven_model"))   # C2V_OFFLINE=1: use cached lines only, no API calls
        fb = defaults().get("bn_voice_offline")
        if not fb: raise SystemExit("ElevenLabs unreachable and no offline Bangla voice (bn_voice_offline) is configured")
        print(f"  → ElevenLabs unreachable; using the offline Bangla voice {fb}"); return bangla_backend({**cfg, "bn_voice": fb})
    if kind == "indicf5": return IndicF5(arg or "bn_male_ref", float(defaults().get("indicf5_speed", 1.2)))
    if kind == "mimic3": return Mimic3Bangla(int(arg or 4))
    if kind == "clone": return BanglaClone((cfg.get("voice") or defaults().get("voice")).split(":", 1)[1], cfg.get("speed"))
    raise SystemExit(f"unknown bn_voice '{spec}'")


def apply_brands(text, lang="en"):
    """Replace brand names with their speakable spelling from config.json before synthesis (captions keep the real spelling)."""
    for brand, v in (defaults().get("brands") or {}).items():
        say = v.get("say_bn" if lang.startswith("bn") else "say")
        if say: text = re.sub(rf"\b{re.escape(brand)}\b", say, text)
    return text


class Silent:
    """Preview voice: silence sized by text length (≈ the real voice's pace). No cost, no model. C2V_FAKE_TTS=1 or `c2v.py preview`."""
    key = "fake|silent"
    def say(self, text): return np.zeros(int(SR * max(0.8, 0.062 * len(text))), np.float32)


def backend(cfg):
    if os.environ.get("C2V_FAKE_TTS"): return Silent()
    v = cfg.get("voice") or defaults().get("voice") or "af_heart"
    lang = (cfg.get("lang") or "en").lower()
    # Bangla uses bn_voice (IndicF5) unless THIS script explicitly asks for an ElevenLabs voice; the global English default (config "voice") must not hijack it
    if lang.startswith("bn") and not (cfg.get("voice") or "").startswith("eleven:") and (cfg.get("voice_engine") or defaults().get("voice_engine")) != "elevenlabs":
        return bangla_backend(cfg)
    engine = cfg.get("voice_engine") or defaults().get("voice_engine") or "local"
    if v.startswith("clone:") and engine == "elevenlabs":
        name = v.split(":", 1)[1]; prof = json.load(open(os.path.join(VOICES, name, "profile.json")))
        el = prof.get("elevenlabs", {})
        if not el.get("voice_id"): raise SystemExit(f"no ElevenLabs voice for '{name}' yet: run c2v.py voice-eleven {name}")
        return ElevenLabs(el["voice_id"], lang, cfg.get("eleven_model") or el.get("model"), el.get("settings"))
    if v.startswith("eleven:"): return ElevenLabs(v.split(":", 1)[1], lang, cfg.get("eleven_model"))
    if v.startswith("chirp:"): return Chirp(v.split(":", 1)[1], lang, cfg.get("chirp_speed"), cfg.get("chirp_tones"))   # English house voice (Google Chirp 3 HD)
    if lang.startswith("bn"):
        if not v.startswith("clone:"): raise SystemExit('Bangla narration needs a cloned voice: set "voice": "clone:<name>"')
        return BanglaClone(v.split(":", 1)[1], cfg.get("speed"))
    if v.startswith("azure:"): return AzureTTS(v.split(":", 1)[1], cfg.get("azure_rate", "+0%"))   # e.g. azure:en-US-AndrewMultilingualNeural
    if v.startswith("clone:"): return Clone(v.split(":", 1)[1], cfg.get("speed"))
    # pre-trained narrator (house default: am_michael at voice_speed 1.2 ≈ 195 wpm, clean, no post-processing)
    return Kokoro(v, cfg.get("speed", defaults().get("voice_speed", 1.0)), "en-us" if lang == "en" else lang)


# ------------------------------------------------------------------ enrolment
def _ffmpeg_to_wav(src, dst, clean=False):
    """Raw by default: only mono + 24 kHz. clean=True adds rumble/hiss filtering for noisy recordings."""
    af = ["-af", "highpass=f=70,lowpass=f=11000,afftdn=nf=-28"] if clean else []
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", str(SR), *af, dst], check=True)


def _segments(a, thr_db=-38, min_gap=0.28):
    """speech segments split at pauses ≥ min_gap seconds."""
    hop = int(0.02 * SR); n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms / (rms.max() + 1e-9)); on = db > thr_db
    segs, i = [], 0
    while i < n:
        if on[i]:
            j = i
            while j < n and (on[j] or (j + int(min_gap / 0.02) < n and on[j:j + int(min_gap / 0.02)].any())): j += 1
            segs.append((i * hop, min(len(a), j * hop))); i = j
        else: i += 1
    return segs


def add_voice(name, src, text=None, steps=8, clean=False):
    """Default keeps the speaker's recording raw: no denoise, no EQ, no level change, natural pauses kept."""
    os.makedirs(os.path.join(VOICES, name), exist_ok=True)
    d = os.path.join(VOICES, name)
    ext = os.path.splitext(src)[1].lower() or ".wav"
    for f in os.listdir(d):
        if f.startswith("source."): os.remove(os.path.join(d, f))
    shutil.copyfile(src, os.path.join(d, "source" + ext))   # keep the untouched original (Bangla conversion uses all of it)
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "in.wav"); _ffmpeg_to_wav(src, w, clean)
        a, _ = sf.read(w, dtype="float32")
    full = len(a) / SR
    segs = _segments(a)
    # choose a clean window of 8–18 s made of whole phrases (prefer the loudest, steadiest stretch)
    if text and full <= 22:
        ref = trim(a, 0.02, 0.1, 0.15); ref_text = text.strip()
    else:
        best = None
        for i in range(len(segs)):
            for j in range(i, len(segs)):
                s0, s1 = segs[i][0], segs[j][1]; dur = (s1 - s0) / SR
                if dur > 18: break
                if dur < 8 and j < len(segs) - 1: continue
                chunk = a[s0:s1]; speech = sum(e - b for b, e in segs[i:j + 1]) / SR
                score = speech / dur - abs(dur - 13) * 0.02
                if best is None or score > best[0]: best = (score, s0, s1)
        if best is None: best = (0, 0, min(len(a), 18 * SR))
        ref = a[max(0, best[1] - int(0.1 * SR)): best[2] + int(0.15 * SR)]
        ref_text = transcribe(ref, model="base.en")
    sf.write(os.path.join(d, "ref.wav"), ref, SR)   # untouched slice of the original: pauses, breaths and room sound included
    prof = {"ref_text": ref_text, "num_steps": steps, "speed": 1.0, "raw": not clean, "source_seconds": round(full, 1), "ref_seconds": round(len(ref) / SR, 1)}
    json.dump(prof, open(os.path.join(d, "profile.json"), "w"), indent=2)
    heard = transcribe(ref, model="base.en")
    return prof, heard


def test_voice(name, lines=None):
    c = Clone(name); outs = []
    lines = lines or ["Every second, your body replaces about three million red blood cells.",
                      "Here's how that actually works, step by step.",
                      "It sounds simple. But underneath, it's one of the most precise systems we know."]
    for t in lines:
        a = c.say(t, verbose=False); outs.append(a); outs.append(np.zeros(int(0.45 * SR), np.float32))
        print(f"  {match_score(t, transcribe(a, model='base.en')):.2f}  {t}")
    p = os.path.join(VOICES, name, "test.wav"); sf.write(p, np.concatenate(outs), SR); return p


# ------------------------------------------------------------------ portable profile (text, for claude.ai Project storage)
def export_profile(name):
    """voices/<name>/profile.portable.json — profile + reference audio as base64 Ogg/Opus (≈100–200 KB)."""
    import base64
    d = os.path.join(VOICES, name)
    with tempfile.TemporaryDirectory() as td:
        o = os.path.join(td, "ref.ogg")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(d, "ref.wav"), "-c:a", "libopus", "-b:a", "64k", "-ac", "1", o], check=True)
        b = base64.b64encode(open(o, "rb").read()).decode()
    data = {"name": name, "profile": json.load(open(os.path.join(d, "profile.json"))), "ref_ogg_b64": b}
    data["sources_ogg_b64"] = {}
    for src in source_files(name):  # full original recordings (voice conversion + Bangla cloning), 32 kbps Opus
        stem = os.path.splitext(os.path.basename(src))[0]
        with tempfile.TemporaryDirectory() as td:
            o = os.path.join(td, "src.ogg")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-c:a", "libopus", "-b:a", "32k", "-ac", "1", "-ar", "24000", o], check=True)
            data["sources_ogg_b64"][stem] = base64.b64encode(open(o, "rb").read()).decode()
    p = os.path.join(d, "profile.portable.json"); json.dump(data, open(p, "w")); return p


def import_profile(path):
    import base64
    data = json.load(open(path)); d = os.path.join(VOICES, data["name"]); os.makedirs(d, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        o = os.path.join(td, "ref.ogg"); open(o, "wb").write(base64.b64decode(data["ref_ogg_b64"]))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", o, "-ac", "1", "-ar", str(SR), os.path.join(d, "ref.wav")], check=True)
        srcs = dict(data.get("sources_ogg_b64") or {})
        if data.get("source_ogg_b64"): srcs.setdefault("source", data["source_ogg_b64"])   # older exports
        for stem, b in srcs.items():
            for f in os.listdir(d):
                if f.startswith(stem + "."): os.remove(os.path.join(d, f))
            open(os.path.join(d, stem + ".ogg"), "wb").write(base64.b64decode(b))
    json.dump(data["profile"], open(os.path.join(d, "profile.json"), "w"), indent=2)
    return data["name"]
