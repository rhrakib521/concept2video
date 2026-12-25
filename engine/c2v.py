#!/usr/bin/env python3
"""concept2video — turn a scripted project into a narrated, animated MP4.

  c2v.py tts      <project>                 synthesize narration, compute scene timings + captions
  c2v.py stills   <project> [scene] [t,...]  render full-size check frames (PNG) for review
  c2v.py render   <project> [scene ...]      render scene videos (skips up-to-date ones unless --force)
  c2v.py music    <project>                 generate the ambient music bed
  c2v.py assemble <project>                 concat scenes + voice + ducked music → final mp4 + srt
  c2v.py all      <project>                 tts → render → music → assemble
  c2v.py plan     <project> [--seed N] [--look NAME|auto] [--force]   director: write a varied storyboard (scenes/NN.json) from the narration
  c2v.py preview  <project>                 silent animatic: fake voice (no model, no cost) → render → music → assemble

  c2v.py voice-route <project>                                    GUARD before tts: which voice this project uses (+ Chirp sign-in check)
  c2v.py ref-add    <name> <audio> --text "exact words" [--tone excited]   register an emotion reference clip for IndicF5 (ref-list shows them)
  c2v.py voice-add  <name> <recording> [--text "exact words"]   create a cloned-voice profile in voices/<name>/
  c2v.py voice-test <name>                                        speak 3 test lines → voices/<name>/test.wav
  c2v.py voice-export <name>                                      → voices/<name>/profile.portable.json (text; store anywhere)
  c2v.py voice-import <file.portable.json>                        restore a profile from that file
  c2v.py voice-eleven <name>                                      ElevenLabs clone (needs api.elevenlabs.io network secret)
  c2v.py voice-default <name|preset>                              default voice for scripts without "voice"
"""
import glob, sys, os, json, hashlib, subprocess, threading, time, re, shutil, functools, http.server, socketserver
if __name__ == "__main__" and os.name == "nt" and not sys.flags.utf8_mode:   # his PC: config.json and scripts hold Bangla, Windows opens files as cp1252 → rerun in UTF-8 mode
    sys.exit(subprocess.call([sys.executable, "-X", "utf8", *sys.argv]))
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000
CHROME_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
               "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--font-render-hinting=none"]


def load(proj):
    pdir = os.path.join(ROOT, proj) if not os.path.isabs(proj) else proj
    cfg = json.load(open(os.path.join(pdir, "script.json")))
    gp = os.path.join(ROOT, "config.json")   # house defaults (narrator, pacing) unless the script sets its own
    if os.path.exists(gp):
        g = json.load(open(gp))
        for key in ("voice", "sentence_gap", "lead", "tail"):
            if key == "voice" and str(cfg.get("lang", "en")).lower().startswith("bn"): continue   # Bangla uses bn_voice (IndicF5), never the English house voice
            if key in g: cfg.setdefault(key, g[key])
    os.makedirs(os.path.join(pdir, "build", "audio"), exist_ok=True)
    os.makedirs(os.path.join(pdir, "build", "scenes"), exist_ok=True)
    return pdir, cfg


def rel(pdir): return os.path.relpath(pdir, ROOT)


# ------------------------------------------------------------------ TTS
def sentences_of(scene):
    out = []
    for s in scene["narration"]:
        if isinstance(s, str): out.append({"text": s, "say": s, "pause": None})
        else: out.append({"text": s["text"], "say": s.get("say", s["text"]), "pause": s.get("pause"),
                          "silent": s.get("silent", False), "dur": s.get("dur"), "beats": s.get("beats"), "tone": s.get("tone")})
    return out


def detect_beats(path, sr=22050):
    """Tempo and first-beat offset of a music file: spectral-flux onsets, autocorrelation tempo (70–180 bpm), best phase."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-t", "90", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32); hop, nfft = 512, 2048
    fr = np.lib.stride_tricks.sliding_window_view(x, nfft)[::hop] * np.hanning(nfft)
    mag = np.log1p(np.abs(np.fft.rfft(fr, axis=1)))
    flux = np.maximum(0, np.diff(mag, axis=0)); env = flux.sum(1)
    benv = flux[:, :int(200 * nfft / sr)].sum(1)            # kick/bass onsets: used only to tell the beat from the off-beat
    env = env - np.convolve(env, np.ones(16) / 16, "same"); env = np.maximum(env, 0)
    fps = sr / hop; ac = np.correlate(env, env, "full")[len(env) - 1:]
    lags = np.arange(int(fps * 60 / 180), int(fps * 60 / 70) + 1)
    w = np.exp(-0.5 * (np.log2(60 * fps / lags / 120) / 0.9) ** 2)          # mild preference for ~120 bpm
    lag = lags[np.argmax(ac[lags] * w)]
    lag = lag + (ac[lag + 1] > ac[lag - 1]) * 0.5 - 0.25 if 1 <= lag < len(ac) - 1 else lag   # sub-frame refine
    period0 = lag / fps; T = len(env) / fps
    # fine search over tempo (±3 %) and phase together: a 0.5 % tempo error drifts a whole beat in a minute
    sm = np.convolve(env, np.hanning(5), "same")
    def score(per, o): idx = np.round(np.arange(o, T - 0.05, per) * fps).astype(int); return sm[idx].sum() / len(idx)
    best = (-1, period0, 0.0)
    for per in period0 * np.linspace(0.97, 1.03, 241):
        for o in np.arange(0, per, 0.5 / fps):
            v = score(per, o)
            if v > best[0]: best = (v, per, o)
    _, per, o = best
    bs = np.convolve(benv, np.hanning(5), "same")
    on_grid = lambda oo: bs[np.round(np.arange(oo, T - 0.05, per) * fps).astype(int)].mean()
    if on_grid((o + per / 2) % per) > 1.25 * on_grid(o): o = (o + per / 2) % per
    o = o + (hop + nfft / 2) / sr   # flux index i compares frames i and i+1; time a frame at its window centre
    return round(float(60 / per), 2), round(float(o % per), 3)


def caption_chunks(text, t0, t1, max_words=7):
    words = text.split()
    if not words: return []
    # break at a sentence end or comma where possible: "কোনো শব্দ হয় | না।" shows the opposite meaning for a moment (2026-12-25)
    def after(w): return 0 if w[-1] in "।?!." else 1 if w[-1] in ",;:—" else 8
    best = [(0, 0)] + [(1e9, 0)] * len(words)      # best[j] = (cost, start of the last group) for the first j words
    for j in range(1, len(words) + 1):
        for i in range(max(0, j - max_words - 1), j):
            c = best[i][0] + 0.5 * (j - i - max_words + 2) ** 2 + (after(words[j - 1]) if j < len(words) else 0)
            if c < best[j][0]: best[j] = (c, i)
    groups, j = [], len(words)
    while j: i = best[j][1]; groups.insert(0, words[i:j]); j = i
    weights = [sum(len(w) + 1 for w in g) for g in groups]; tot = sum(weights)
    out, t = [], t0
    for g, w in zip(groups, weights):
        d = (t1 - t0) * w / tot
        out.append({"start": round(t, 3), "end": round(t + d, 3), "text": " ".join(g)}); t += d
    return out


def cmd_tts(proj):
    pdir, cfg = load(proj)
    import voices
    _vb = []
    def get_vb():   # the voice backend loads only if a line is actually spoken (launch films may be text-only)
        if not _vb:
            _vb.append(voices.backend(cfg)); print(f"voice: {_vb[0].key.split('|')[0]} {_vb[0].key.split('|')[1]}")
        return _vb[0]
    fps = cfg.get("fps", 30)
    # music-driven mode: cut on the beat of a supplied track (script.json "music_file"; "bpm"/"beat_offset" override detection)
    grid = None
    if cfg.get("music_file"):
        mf = os.path.join(pdir, cfg["music_file"])
        bpm, off0 = (cfg["bpm"], cfg.get("beat_offset", 0.0)) if cfg.get("bpm") else detect_beats(mf)
        grid = (60 / bpm, off0); print(f"music: {cfg['music_file']}  {bpm} bpm, first beat {off0:.2f}s  (scene cuts snap to beats)")
    elif cfg.get("beat_sync") and cfg.get("music") in BRIGHT_BPM:   # the generated bed's tempo is known exactly
        grid = (60 / BRIGHT_BPM[cfg["music"]], 0.0); print(f"music: generated '{cfg['music']}' at {BRIGHT_BPM[cfg['music']]} bpm (scene cuts snap to beats)")
    t_global, frames_global = 0.0, 0
    cache = os.path.join(pdir, "build", "audio", "cache"); os.makedirs(cache, exist_ok=True)
    timings = {"scenes": {}, "total": 0}
    gap, lead, tail = cfg.get("sentence_gap", 0.38), cfg.get("lead", 0.7), cfg.get("tail", 1.0)
    for si, sc in enumerate(cfg["scenes"]):
        sl = lead
        if grid:   # music mode: the first scene waits for the first beat; later scenes start on the beat the previous one ended on
            sl = grid[1] if si == 0 else 0.0
        parts, cues, caps = [np.zeros(int(round(sl * SR)), np.float32)], [], []
        t = sl
        for i, s in enumerate(sentences_of(sc)):
            if s.get("silent"):   # on-screen text only: a cue with no voice; length in seconds ("dur") or beats ("beats")
                d = s["dur"] if s.get("dur") else (s["beats"] * grid[0] if s.get("beats") and grid else 1.5)
                a = np.zeros(int(round(d * SR)), np.float32)
                cues.append({"start": round(t, 3), "end": round(t + d, 3), "text": s["text"], "silent": True})
            else:
                vb = get_vb()
                spoken = voices.apply_brands(s["say"], cfg.get("lang", "en"))   # key on what is actually spoken
                if s.get("tone") and s["tone"] != "calm" and getattr(vb, "supports_tone", False): spoken = f"[{s['tone']}]" + spoken   # tone tag: only for voices that understand it (IndicF5); calm = untagged
                key = hashlib.sha1(f"{vb.key}|{vb.cache_text(spoken) if hasattr(vb, 'cache_text') else spoken}".encode()).hexdigest()[:16]
                fp = os.path.join(cache, key + ".wav")
                if not os.path.exists(fp):
                    sf.write(fp, vb.say(spoken), SR)
                a, _ = sf.read(fp, dtype="float32")
                d = len(a) / SR
                cues.append({"start": round(t, 3), "end": round(t + d, 3), "text": s["text"]})
                caps += caption_chunks(s["text"], t, t + d)
            parts.append(a)
            p = s["pause"] if s["pause"] is not None else (0.0 if s.get("silent") and grid else gap)   # beat-length cards butt together
            parts.append(np.zeros(int(round(p * SR)), np.float32)); t += d + p
        last_silent = bool(sc["narration"]) and isinstance(sc["narration"][-1], dict) and sc["narration"][-1].get("silent", False)
        if not (grid and last_silent): t += max(0, tail - gap)
        t = max(t, sc.get("min_duration", 0))
        beats = []
        if grid:   # end the scene exactly on a beat, and tell the scene where its beats fall
            bp, b0 = grid; end = t_global + t; tol = 0.5 / fps / bp     # half a frame: frame rounding must not cost a beat
            end = b0 + np.ceil((end - b0) / bp - tol) * bp
            frames = int(round(end * fps)) - frames_global
            k0 = int(np.ceil((t_global - b0) / bp - tol))
            beats = [round(max(0.0, b0 + j * bp - t_global), 3) for j in range(max(0, k0), int(round((end - b0) / bp)) + 1)]
        else:
            frames = int(np.ceil(t * fps))
        dur = frames / fps; frames_global += frames; t_global = frames_global / fps
        audio = np.concatenate(parts); audio = np.pad(audio, (0, max(0, int(round(dur * SR)) - len(audio))))[:int(round(dur * SR))]
        sf.write(os.path.join(pdir, "build", "audio", sc["id"] + ".wav"), audio, SR)
        timings["scenes"][sc["id"]] = {"duration": dur, "frames": frames, "cues": cues, "captions": caps, "beats": beats}
        timings["total"] += dur
        print(f"  {sc['id']:<22} {dur:6.2f}s  {len(cues)} lines")
    if grid: timings["bpm"], timings["beat_offset"] = round(60 / grid[0], 2), grid[1]
    json.dump(timings, open(os.path.join(pdir, "build", "timings.json"), "w"), indent=1)
    print(f"total {timings['total']:.1f}s ({timings['total']/60:.2f} min)")


def cmd_bn_qa(proj, rounds=None):
    """Bangla take checker + retake loop (IndicF5 only). Measures every cached line: সোলার must be a dental s, place names one clean word,
    "?" lines must rise at the end (config "bn_qa"). Failing lines lose their cached take and are re-voiced; after the allowed rounds the best-scoring
    take of each line is kept. Run after `tts`; it re-runs `tts` itself so the scene audio is rebuilt from the chosen takes."""
    import voices, shutil, subprocess as sp
    pdir, cfg = load(proj); q = {**(voices.defaults().get("bn_qa") or {}), **(cfg.get("bn_qa") or {})}
    rounds = rounds or int(q.get("rounds", 6)); vb = voices.backend(cfg)
    if type(vb).__name__ != "IndicF5": sys.exit(f"bn-qa is for the IndicF5 voice; this project uses {type(vb).__name__}")
    cache = os.path.join(pdir, "build", "audio", "cache"); qd = os.path.join(pdir, "build", "qa"); os.makedirs(os.path.join(qd, "takes"), exist_ok=True)
    state_p = os.path.join(qd, "state.json"); state = json.load(open(state_p)) if os.path.exists(state_p) else {}
    def lines():
        out = {}
        for sc in cfg["scenes"]:
            for s in sentences_of(sc):
                if s.get("silent"): continue
                spoken = voices.apply_brands(s["say"], cfg.get("lang", "en"))
                if s.get("tone") and s["tone"] != "calm" and getattr(vb, "supports_tone", False): spoken = f"[{s['tone']}]" + spoken
                key = hashlib.sha1(f"{vb.key}|{vb.cache_text(spoken)}".encode()).hexdigest()[:16]
                t = s["text"]
                out[key] = {"key": key, "wav": os.path.join(cache, key + ".wav"), "text": t, "tone": s.get("tone"),
                            "question": t.rstrip().endswith("?"), "dental": [w for w in q.get("dental", []) if w in t],
                            "pieces": [w for w in q.get("pieces", []) if w in t]}
        return out
    for rnd in range(1, rounds + 1):
        L = lines(); todo = [v for k, v in L.items() if v["question"] or v["dental"] or v["pieces"]]
        todo = [v for v in todo if os.path.exists(v["wav"]) and not (state.get(v["key"], {}).get("passed") and state[v["key"]].get("file") == v["wav"])]
        if not todo: print("bn-qa: every checked line passes"); break
        print(f"bn-qa round {rnd}/{rounds}: checking {len(todo)} lines")
        ip, op = os.path.join(qd, "in.json"), os.path.join(qd, "out.json"); json.dump(todo, open(ip, "w"), ensure_ascii=False)
        py = voices.indicf5_python()
        r = sp.run([py, "-W", "ignore", os.path.join(os.path.dirname(os.path.abspath(__file__)), "bn_qa.py"), ip, op], stdout=sp.PIPE, stderr=sp.DEVNULL, text=True, env=voices.indicf5_env())
        print("\n".join(l for l in r.stdout.splitlines() if l.startswith(("PASS", "FAIL"))))
        res = json.load(open(op)); fails = []
        for v in todo:
            k = v["key"]; rr = res[k]; st = state.setdefault(k, {"takes": []}); n = len(st["takes"]) + 1
            tf = os.path.join(qd, "takes", f"{k}_{n}.wav"); shutil.copy(v["wav"], tf)
            st["takes"].append({"file": tf, "score": rr["score"], "pass": rr["pass"], "reasons": rr["reasons"]}); st["text"] = v["text"]
            if rr["pass"]: st["passed"] = True; st["file"] = v["wav"]
            else: fails.append(k)
        json.dump(state, open(state_p, "w"), ensure_ascii=False, indent=1)
        if not fails: print("bn-qa: all lines pass"); break
        if rnd == rounds: break
        for k in fails: os.remove(L[k]["wav"])
        cmd_tts(proj)       # regenerates only the deleted lines
    # keep the best take of any line that never passed
    L = lines(); bad = []
    for k, v in L.items():
        st = state.get(k)
        if not st or st.get("passed") or not st["takes"]: continue
        best = max(st["takes"], key=lambda t: t["score"]); shutil.copy(best["file"], v["wav"]); bad.append((v["text"], best["score"], best["reasons"]))
    json.dump(state, open(state_p, "w"), ensure_ascii=False, indent=1)
    cmd_tts(proj)
    passed = sum(1 for k in L if state.get(k, {}).get("passed")); checked = sum(1 for k in L if k in state)
    print(f"bn-qa result: {passed}/{checked} checked lines pass")
    for t, sc, rs in bad: print(f"  best-effort (never passed): {t[:50]}  score {sc}  {rs}")


# ------------------------------------------------------------------ browser
class _Quiet(http.server.SimpleHTTPRequestHandler):
    """static server with HTTP Range support (Chrome needs it to seek inside video files)."""
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); self.send_header("Accept-Ranges", "bytes"); super().end_headers()
    def send_head(self):
        rng = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path): return super().send_head()
        size = os.path.getsize(path)
        m = re.match(r"bytes=(\d*)-(\d*)", rng)
        start = int(m.group(1)) if m and m.group(1) else 0
        end = int(m.group(2)) if m and m.group(2) else size - 1
        end = min(end, size - 1)
        if start > end: self.send_error(416); return None
        f = open(path, "rb"); f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path)); self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1)); self.end_headers()
        self._range_len = end - start + 1
        return f
    def copyfile(self, src, dst):
        n = getattr(self, "_range_len", None)
        if n is None: return super().copyfile(src, dst)
        while n > 0:
            chunk = src.read(min(65536, n))
            if not chunk: break
            dst.write(chunk); n -= len(chunk)


class _Server(socketserver.ThreadingTCPServer):
    # Chrome opens many connections at once while a scene loads (modules, fonts, icons). The default listen backlog of 5
    # is enough on Linux (extra SYNs wait), but Windows refuses them outright -> "ERR_CONNECTION_REFUSED ... kit.js".
    request_queue_size = 128
    daemon_threads = True
    allow_reuse_address = True


def serve():
    srv = _Server(("127.0.0.1", 0), functools.partial(_Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def open_scene(pw, port, pdir, cfg, sid):
    W, H = cfg.get("width", 1920), cfg.get("height", 1080)
    b = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH","/usr/bin/google-chrome"), args=CHROME_ARGS)
    pg = b.new_page(viewport={"width": W, "height": H})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.goto(f"http://127.0.0.1:{port}/engine/player.html?p={rel(pdir)}&s={sid}" + (f"&look={os.environ['C2V_LOOK']}" if os.environ.get("C2V_LOOK") else ""))   # C2V_LOOK=comic previews any look without editing script.json
    try:
        pg.wait_for_function("window.__ready", timeout=60000)
    except Exception:
        raise SystemExit(f"[{sid}] scene failed to build:\n  " + "\n  ".join(errs or ["(no error captured)"]))
    return b, pg, errs


def cmd_stills(proj, sid=None, times=None):
    pdir, cfg = load(proj)
    from playwright.sync_api import sync_playwright
    tm = json.load(open(os.path.join(pdir, "build", "timings.json")))
    ids = [sid] if sid else [s["id"] for s in cfg["scenes"]]
    od = os.path.join(pdir, "build", "stills"); os.makedirs(od, exist_ok=True)
    srv, port = serve(); out = []
    with sync_playwright() as pw:
        for i in ids:
            d = tm["scenes"][i]["duration"]
            ts = times or [round(c["end"] - 0.2, 2) for c in tm["scenes"][i]["cues"]][-2:] + [round(d * 0.5, 2)]
            b, pg, errs = open_scene(pw, port, pdir, cfg, i)
            for t in sorted(set(ts)):
                pg.evaluate(f"window.__seek({t})")
                f = os.path.join(od, f"{i}_{t:06.2f}.jpg"); pg.screenshot(path=f, type="jpeg", quality=90); out.append(f)
            if errs: print(f"[{i}] console errors:", *errs[:5], sep="\n  ")
            b.close()
    srv.shutdown(); print("\n".join(out))


def scene_hash(pdir, cfg, sc, tm):
    h = hashlib.sha1()
    sd = os.path.dirname(os.path.join(pdir, sc["module"]))
    for f in sorted(glob.glob(os.path.join(sd, "*.js"))) + [os.path.join(ROOT, "engine/kit.js"), os.path.join(ROOT, "engine/kit.css"), os.path.join(ROOT, "engine/toon.js"), os.path.join(ROOT, "engine/toon_bg2.js"), os.path.join(ROOT, "engine/recipes.js"), os.path.join(ROOT, "engine/looks.json"), os.path.join(ROOT, "engine/toon.css"), os.path.join(ROOT, "engine/player.html")]:
        h.update(open(f, "rb").read())
    h.update(os.environ.get("C2V_LOOK", "").encode()); h.update(json.dumps([tm, {k: cfg.get(k) for k in ("theme", "brand", "captions", "width", "height", "fps", "style", "look", "seed")}, len(cfg["scenes"]), cfg["scenes"].index(sc), sc.get("style")], sort_keys=True).encode())
    return h.hexdigest()[:16]


def render_one(pw, port, pdir, cfg, sc, tm):
    fps, crf = cfg.get("fps", 30), cfg.get("crf", 18)
    sid = sc["id"]; frames = tm["frames"]
    out = os.path.join(pdir, "build", "scenes", sid + ".mp4"); tmp = out[:-4] + ".part.mp4"
    b, pg, errs = open_scene(pw, port, pdir, cfg, sid)
    json.dump(pg.evaluate("window.__sfx || []"), open(os.path.join(pdir, "build", "scenes", sid + ".sfx.json"), "w"))
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "mjpeg", "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf), "-pix_fmt", "yuv420p", "-r", str(fps), "-movflags", "+faststart", tmp],
                          stdin=subprocess.PIPE)
    t0 = time.time()
    for f in range(frames):
        pg.evaluate(f"window.__seek({f / fps})")
        ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
        if f and f % 150 == 0:
            el = time.time() - t0; print(f"  {sid}: {f}/{frames} frames  ({f/el:.1f} fps, ~{(frames-f)/(f/el):.0f}s left)", flush=True)
    ff.stdin.close(); rc = ff.wait(); b.close()
    if rc != 0: raise SystemExit(f"ffmpeg failed on {sid}")
    os.replace(tmp, out)
    if errs: print(f"[{sid}] console errors:", *errs[:5], sep="\n  ")
    print(f"  ✓ {sid}  {frames} frames in {time.time()-t0:.0f}s")


def cmd_render(proj, only=None, force=False):
    pdir, cfg = load(proj)
    from playwright.sync_api import sync_playwright
    tmj = json.load(open(os.path.join(pdir, "build", "timings.json")))
    hashes_f = os.path.join(pdir, "build", "scenes", "hashes.json")
    hashes = json.load(open(hashes_f)) if os.path.exists(hashes_f) else {}
    srv, port = serve()
    with sync_playwright() as pw:
        for sc in cfg["scenes"]:
            if only and sc["id"] not in only: continue
            tm = tmj["scenes"][sc["id"]]; h = scene_hash(pdir, cfg, sc, tm)
            out = os.path.join(pdir, "build", "scenes", sc["id"] + ".mp4")
            if not force and hashes.get(sc["id"]) == h and os.path.exists(out): print(f"  = {sc['id']} up to date"); continue
            render_one(pw, port, pdir, cfg, sc, tm)
            hashes[sc["id"]] = h; json.dump(hashes, open(hashes_f, "w"), indent=1)
    srv.shutdown()


# ------------------------------------------------------------------ music
def cmd_music(proj):
    pdir, cfg = load(proj)
    tm = json.load(open(os.path.join(pdir, "build", "timings.json")))
    dur = tm["total"] + 1.0; sr = 44100; n = int(dur * sr); t = np.arange(n) / sr
    mood = cfg.get("music", "ambient")
    if mood == "none": return
    if cfg.get("music_file"):   # a supplied (licensed) track: trim to the video and fade out over the last 2.5 s
        out = os.path.join(pdir, "build", "audio", "music.wav"); total = tm["total"]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(pdir, cfg["music_file"]), "-t", f"{total:.3f}", "-ac", "2", "-ar", "44100",
                        "-af", f"afade=t=out:st={max(0, total - 2.5):.3f}:d=2.5", out], check=True)
        print(f"music {total:.1f}s (file {cfg['music_file']})"); return
    rng = np.random.default_rng(3)
    if mood in ("upbeat", "playful", "curious"):
        mix = music_bright(mood, dur, sr)
        sf.write(os.path.join(pdir, "build", "audio", "music.wav"), mix, sr); print(f"music {dur:.1f}s ({mood})"); return
    # chord progressions (MIDI), one chord per bar
    progs = {"ambient": [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]],
             "uplifting": [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]],
             "tense": [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [46, 53, 58, 62, 65], [44, 51, 56, 59, 63]]}
    prog = progs.get(mood, progs["ambient"]); bpm = 84 if mood != "tense" else 92
    beat = 60 / bpm; bar = beat * 8
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    L = np.zeros(n); R = np.zeros(n)
    nb = int(np.ceil(dur / bar)) + 1
    for bi in range(nb):
        ch = prog[bi % len(prog)]; s0 = bi * bar; s1 = s0 + bar
        i0, i1 = int(s0 * sr), min(n, int((s1 + 2.5) * sr))
        if i0 >= n: break
        tt = t[i0:i1] - s0
        env = np.clip(tt / 1.6, 0, 1) * np.clip((bar + 2.5 - tt) / 2.5, 0, 1)
        for vi, m in enumerate(ch):
            f = hz(m)
            for det, pan in ((-0.11, 0.25), (0.11, 0.75)):
                ff = f * 2 ** (det / 12)
                wave = np.sin(2 * np.pi * ff * tt + vi) * 0.6 + np.sin(4 * np.pi * ff * tt + vi * 2) * 0.12 + np.sin(6 * np.pi * ff * tt) * 0.04
                g = env * (0.055 if vi else 0.08)
                L[i0:i1] += wave * g * (1 - pan); R[i0:i1] += wave * g * pan
        # sparkle arpeggio on 8ths, soft
        arp = [ch[2] + 12, ch[3] + 12, ch[4] + 12, ch[3] + 12]
        for k_ in range(16):
            ts = s0 + k_ * beat / 2
            if rng.random() < 0.35: continue
            j0 = int(ts * sr); j1 = min(n, j0 + int(1.6 * sr))
            if j0 >= n: break
            ta = t[j0:j1] - ts; f = hz(arp[k_ % 4])
            note = np.sin(2 * np.pi * f * ta) * np.exp(-ta * 3.2) * (1 - np.exp(-ta * 400)) * 0.035
            p = 0.3 + 0.4 * rng.random(); L[j0:j1] += note * (1 - p); R[j0:j1] += note * p
        # low pulse
        for k_ in range(0, 8, 2 if mood == "tense" else 4):
            ts = s0 + k_ * beat; j0 = int(ts * sr); j1 = min(n, j0 + int(1.2 * sr))
            if j0 >= n: break
            ta = t[j0:j1] - ts; note = np.sin(2 * np.pi * hz(ch[0] - 12) * ta) * np.exp(-ta * 2.2) * (1 - np.exp(-ta * 60)) * 0.12
            L[j0:j1] += note; R[j0:j1] += note
    # reverb via FFT convolution with decaying noise IR
    ir_n = int(2.8 * sr); irt = np.arange(ir_n) / sr
    def rev(x, seed):
        ir = np.random.default_rng(seed).standard_normal(ir_n) * np.exp(-irt * 2.4); ir[0] = 0
        m = 1 << int(np.ceil(np.log2(len(x) + ir_n)))
        return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)] * 0.035
    L, R = L + rev(L, 1), R + rev(R, 2)
    fade = np.clip(t / 2.5, 0, 1) * np.clip((dur - t) / 3.0, 0, 1)
    mix = np.stack([L * fade, R * fade], 1); mix /= max(1e-6, np.abs(mix).max()) / 0.8
    sf.write(os.path.join(pdir, "build", "audio", "music.wav"), mix.astype(np.float32), sr)
    print(f"music {dur:.1f}s ({mood})")


BRIGHT_BPM = {"upbeat": 108, "playful": 116, "curious": 96}   # generated beds; "beat_sync": true cuts scenes on these beats


def music_bright(mood, dur, sr=44100):
    """Light, bright bed: plucked chords on the off-beat, round bass, soft kick/shaker. I-V-vi-IV (upbeat) or ii-V-I-vi (playful/curious)."""
    rng = np.random.default_rng(5); n = int(dur * sr); t = np.arange(n) / sr
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = {"upbeat": [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
            "playful": [[62, 65, 69], [55, 59, 62], [60, 64, 67], [57, 60, 64]],
            "curious": [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]]}[mood]
    bpm = BRIGHT_BPM[mood]; beat = 60 / bpm; bar = beat * 4
    L = np.zeros(n); R = np.zeros(n)
    def add(i0, x, pan=0.5, g=1.0):
        if i0 >= n: return
        m = min(len(x), n - i0); L[i0:i0 + m] += x[:m] * g * (1 - pan); R[i0:i0 + m] += x[:m] * g * pan
    def pluck(f, d=0.5):
        m = int(d * sr); tt = np.arange(m) / sr
        return (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) + 0.12 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt * 7) * (1 - np.exp(-tt * 800))
    nb = int(np.ceil(dur / bar)) + 1
    for bi in range(nb):
        ch = prog[bi % 4]; s0 = bi * bar
        for b_ in range(4):
            tb = s0 + b_ * beat
            # bass on beats 1 and 3 (+ pickup)
            if b_ in (0, 2):
                m = int(0.45 * sr); tt = np.arange(m) / sr
                add(int(tb * sr), np.sin(2 * np.pi * hz(ch[0] - 24) * tt) * np.exp(-tt * 4) * (1 - np.exp(-tt * 300)), 0.5, 0.33)
            # off-beat chord plucks
            for j, mm in enumerate(ch):
                add(int((tb + beat / 2) * sr) + j * 40, pluck(hz(mm + 12), 0.35), 0.3 + 0.2 * j, 0.06)
            # kick on 1/3, shaker on 8ths
            if b_ in (0, 2):
                m = int(0.25 * sr); tt = np.arange(m) / sr
                add(int(tb * sr), np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14), 0.5, 0.22)
            for h in (0, 0.5):
                m = int(0.05 * sr); x = rng.standard_normal(m) * np.exp(-np.arange(m) / sr * 90)
                x = np.diff(x, prepend=0)  # brighten
                add(int((tb + h * beat) * sr), x, 0.65, 0.025 if h else 0.015)
        # simple melody every other bar
        if bi % 2 == 1 and bi > 1:
            for j, step in enumerate([0, 2, 1, 2]):
                add(int((s0 + j * beat) * sr), pluck(hz(ch[step] + 24), 0.6), 0.55, 0.035)
    fade = np.clip(t / 2.0, 0, 1) * np.clip((dur - t) / 3.0, 0, 1)
    mix = np.stack([L * fade, R * fade], 1); mix /= max(1e-6, np.abs(mix).max()) / 0.8
    return mix.astype(np.float32)


# ------------------------------------------------------------------ assemble
def srt_time(s): h, r = divmod(s, 3600); m, r = divmod(r, 60); return f"{int(h):02}:{int(m):02}:{int(r):02},{int(round((r % 1) * 1000)) % 1000:03}"


def cmd_assemble(proj):
    pdir, cfg = load(proj); b = os.path.join(pdir, "build")
    tm = json.load(open(os.path.join(b, "timings.json")))
    ids = [s["id"] for s in cfg["scenes"]]
    with open(os.path.join(b, "concat.txt"), "w") as f:
        for i in ids: f.write(f"file 'scenes/{i}.mp4'\n")
    voice = np.concatenate([sf.read(os.path.join(b, "audio", i + ".wav"), dtype="float32")[0] for i in ids])
    sf.write(os.path.join(b, "audio", "voice.wav"), voice, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(b, "concat.txt"), "-c", "copy", os.path.join(b, "video.mp4")], check=True)
    music = os.path.join(b, "audio", "music.wav"); slug = cfg.get("slug") or re.sub(r"[^a-z0-9]+", "-", cfg["title"].lower()).strip("-")
    final = os.path.join(pdir, f"{slug}.mp4"); tmp = final[:-4] + ".part.mp4"
    mvol = cfg.get("music_volume", 0.32)
    # sound effects recorded by toon scenes
    ev, off = [], 0.0
    for i in ids:
        fp = os.path.join(b, "scenes", i + ".sfx.json")
        if os.path.exists(fp): ev += [{**e, "t": e["t"] + off} for e in json.load(open(fp))]
        off += tm["scenes"][i]["duration"]
    sfx_f = os.path.join(b, "audio", "sfx.wav")
    if ev and cfg.get("sfx", True):
        import sfx as _sfx
        sf.write(sfx_f, _sfx.build_track(ev, tm["total"]), _sfx.SR)
    elif os.path.exists(sfx_f): os.remove(sfx_f)
    svol = cfg.get("sfx_volume", 0.5)
    if cfg.get("music", "ambient") != "none" and os.path.exists(music) and os.path.exists(sfx_f):
        fc = (f"[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[v1][v2];[2:a]aresample=48000,volume={mvol}[m];"
              f"[m][v1]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=500[md];[3:a]aresample=48000,volume={svol}[fx];"
              f"[v2][md][fx]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[a]")
        args = ["-i", os.path.join(b, "audio", "voice.wav"), "-i", music, "-i", sfx_f, "-filter_complex", fc, "-map", "0:v", "-map", "[a]"]
    elif cfg.get("music", "ambient") != "none" and os.path.exists(music):
        fc = (f"[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[v1][v2];[2:a]aresample=48000,volume={mvol}[m];"
              f"[m][v1]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=500[md];"
              f"[v2][md]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[a]")
        args = ["-i", os.path.join(b, "audio", "voice.wav"), "-i", music, "-filter_complex", fc, "-map", "0:v", "-map", "[a]"]
    else:
        args = ["-i", os.path.join(b, "audio", "voice.wav"), "-filter_complex", "[1:a]aresample=48000,loudnorm=I=-16:TP=-1.5[a]", "-map", "0:v", "-map", "[a]"]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(b, "video.mp4"), *args, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, final)
    # SRT (sentence-chunk captions over the whole video)
    off, n, lines = 0.0, 1, []
    for i in ids:
        for c in tm["scenes"][i]["captions"]:
            lines.append(f"{n}\n{srt_time(off + c['start'])} --> {srt_time(off + c['end'])}\n{c['text']}\n"); n += 1
        off += tm["scenes"][i]["duration"]
    open(final[:-4] + ".srt", "w").write("\n".join(lines))
    print(final)


if __name__ == "__main__":
    argv = sys.argv[1:]; opt_text = None
    if "--text" in argv: i = argv.index("--text"); opt_text = argv[i + 1]; del argv[i:i + 2]
    opt_tone = None
    if "--tone" in argv: i = argv.index("--tone"); opt_tone = argv[i + 1]; del argv[i:i + 2]
    opt_seed = opt_look = None
    opt_rounds = None
    if "--rounds" in argv: i = argv.index("--rounds"); opt_rounds = argv[i + 1]; del argv[i:i + 2]
    if "--seed" in argv: i = argv.index("--seed"); opt_seed = argv[i + 1]; del argv[i:i + 2]
    if "--look" in argv: i = argv.index("--look"); opt_look = argv[i + 1]; del argv[i:i + 2]
    a = [x for x in argv if not x.startswith("--")]; force = "--force" in argv
    if a and a[0].startswith("ref-"):       # emotion / reference clips for IndicF5
        import voices
        if a[0] == "ref-add":   # ref-add <name> <audio> --text "exact words" [--tone excited|serious|worried|question]
            if len(a) < 3 or not opt_text: sys.exit('usage: c2v.py ref-add <name> <audio> --text "exact words" [--tone excited]')
            print(json.dumps(voices.add_ref(a[1], a[2], opt_text, opt_tone), ensure_ascii=False, indent=2))
        elif a[0] == "ref-list":
            c = json.load(open(os.path.join(ROOT, "config.json"))); print(json.dumps(c.get("indicf5_refs", {}), ensure_ascii=False, indent=2))
        sys.exit(0)
    if a and a[0].startswith("voice-"):
        import voices
        if a[0] == "voice-route":   # GUARD: which voice will this project really use? run before any tts (costs nothing, loads no model)
            pd, cfg = load(a[1]); b = voices.backend(cfg); lang = str(cfg.get("lang", "en")).lower()
            want = "IndicF5" if lang.startswith("bn") else "Chirp"
            print(f"{a[1]}: lang={lang} -> {type(b).__name__} ({b.key.split('|')[0]} {b.key.split('|')[1] if '|' in b.key else ''})")
            if type(b).__name__ != want and not cfg.get("voice"): sys.exit(f"STOP: expected {want} for lang={lang} but got {type(b).__name__}. Fix routing before generating.")
            if isinstance(b, voices.Chirp) and not os.environ.get("C2V_OFFLINE") and not voices.chirp_check(b.lang):   # free call: lists voices, bills no characters
                sys.exit("STOP: Chirp is not signed in or not reachable (see above). Fix that before generating.")
            sys.exit(0)
        if a[0] == "voice-add":
            prof, heard = voices.add_voice(a[1], a[2], opt_text)
            print(json.dumps(prof, indent=2)); print("recognizer hears in ref:", heard)
        elif a[0] == "voice-test": print(voices.test_voice(a[1]))
        elif a[0] == "voice-export": print(voices.export_profile(a[1]))
        elif a[0] == "voice-eleven":   # make an ElevenLabs clone from the profile's raw recordings and use it by default
            if not voices.el_check(): sys.exit(1)
            vid = voices.el_instant_clone(a[1]); print("ElevenLabs voice_id:", vid)
            p = os.path.join(ROOT, "config.json"); c = json.load(open(p)) if os.path.exists(p) else {}
            c["voice_engine"] = "elevenlabs"; json.dump(c, open(p, "w"), indent=2); print("default engine: elevenlabs")
        elif a[0] == "voice-import": print("imported", voices.import_profile(a[1]))
        elif a[0] == "voice-default":
            p = os.path.join(ROOT, "config.json"); c = json.load(open(p)) if os.path.exists(p) else {}
            c["voice"] = a[1] if a[1] in ("af_heart",) or "_" in a[1] or a[1].startswith("clone:") else "clone:" + a[1]
            json.dump(c, open(p, "w"), indent=2); print("default voice:", c["voice"])
        sys.exit(0)
    if len(a) < 2: print(__doc__); sys.exit(1)
    cmd, proj = a[0], a[1]
    if cmd == "tts": cmd_tts(proj)
    elif cmd == "bn-qa": cmd_bn_qa(proj, int(opt_rounds) if opt_rounds else None)
    elif cmd == "stills": cmd_stills(proj, a[2] if len(a) > 2 else None, [float(x) for x in a[3].split(",")] if len(a) > 3 else None)
    elif cmd == "render": cmd_render(proj, a[2:] or None, force)
    elif cmd == "music": cmd_music(proj)
    elif cmd == "assemble": cmd_assemble(proj)
    elif cmd == "plan": import director; director.plan(proj, opt_seed, opt_look, force)
    elif cmd == "preview": os.environ["C2V_FAKE_TTS"] = "1"; cmd_tts(proj); cmd_render(proj, None, force); cmd_music(proj); cmd_assemble(proj)
    elif cmd == "all": cmd_tts(proj); cmd_render(proj, None, force); cmd_music(proj); cmd_assemble(proj)
    else: print(__doc__)
