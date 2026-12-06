#!/usr/bin/env python3
"""Video editing for footage the user supplies (screen recordings, phone clips, exports) — ffmpeg under the hood.

  python3 engine/edit.py <edit.json>            run an edit list → output file(s)
  python3 engine/edit.py transcribe <file>      English speech → .srt next to the file (Whisper base.en), for captions/cuts
  python3 engine/edit.py probe <file>           duration, size, fps, audio, loudness

edit.json
{ "output": "projects/<p>/out/final.mp4",
  "fps": 30, "size": [1920, 1080],                     # all clips are conformed to this
  "clips": [                                            # in order; each clip is a segment of a source
    {"src": "uploads/demo.mov", "in": 3.2, "out": 18.0, "speed": 1.0, "zoom": {"x": 0.7, "y": 0.3, "scale": 1.6, "from": 4.0, "to": 9.0}},
    {"src": "uploads/intro.mp4", "in": 0, "out": 4.5, "fade_in": 0.4},
    {"src": "#000000", "dur": 0.6},                      # a colour slug / pause
    {"src": "projects/x/build/scenes/01.mp4"}             # a rendered scene can be a clip too
  ],
  "transitions": "fade:0.4" | "cut",
  "captions": "auto" | "path.srt" | null,                # auto = transcribe the edited audio (English)
  "caption_style": {"size": 40, "pos": "bottom"},
  "voice": "projects/<p>/build/audio/voice.wav" | null, # replace / add narration (aligned at t=0)
  "music": "ambient"|"uplifting"|"tense"|"path.wav"|null, "music_volume": 0.3, "duck": true,
  "color": "clean" | "warm" | "cool" | "punchy" | null,
  "loudness": -16,
  "exports": ["16x9", "9x16", "1x1"],                     # extra crops for reels / square; 9x16 pads with a blurred copy unless "reframe"
  "reframe": {"x": 0.52},                                # 9x16 / 1x1 crop centred on the speaker (talk.py finds the face)
  "lang": "bn" | "en",                                   # caption font/layout for .srt / auto captions
  "voice_polish": "light" | "medium" | null,             # gentle clean-up of a real recording (no gate / RNNoise / de-esser)
  "srt": "path.srt",                                     # copied next to the output
  "overlays": [{"src": "projects/x/build/scenes/03.mp4", "at": 12.4, "dur": 3.0, "pos": "full" | "pip", "in": 0}]
                                                         # B-roll / graphics over the speaker while the speech continues
}
Per-clip "punch": {"scale": 1.12, "x": 0.5, "y": 0.42} holds a static punch-in (jump cuts). Captions can be
{"16x9": "a.ass", "9x16": "b.ass"} (from talk.py). All captions burn with complex shaping (correct Bangla).
"""
import os, sys, json, subprocess, tempfile, shutil, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def run(cmd): subprocess.run(cmd, check=True)
def probe(path):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path], capture_output=True, text=True).stdout)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None); a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    fr = eval(v["r_frame_rate"]) if v else 0
    return {"duration": float(j["format"]["duration"]), "width": v and int(v["width"]), "height": v and int(v["height"]), "fps": round(fr, 3), "audio": bool(a)}


def srt_time(s): h, r = divmod(s, 3600); m, r = divmod(r, 60); return f"{int(h):02}:{int(m):02}:{int(r):02},{int(round((r % 1) * 1000)) % 1000:03}"


def transcribe(path, out_srt=None):
    """English speech → SRT with ~6-word cues (Whisper base.en via sherpa-onnx; 25 s windows split at pauses)."""
    import numpy as np, soundfile as sf, voices
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "a.wav"); run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", "24000", w])
        a, sr = sf.read(w, dtype="float32")
    segs = voices._segments(a, thr_db=-36, min_gap=0.45)
    # merge into ≤ 25 s chunks
    chunks, cur = [], None
    for b, e in segs:
        if cur and (e - cur[0]) / sr < 25: cur[1] = e
        else:
            if cur: chunks.append(tuple(cur))
            cur = [b, e]
    if cur: chunks.append(tuple(cur))
    cues, n = [], 1
    for b, e in chunks:
        txt = voices.transcribe(a[b:e], sr, model="base.en")
        if not txt: continue
        words = txt.split(); t0, t1 = b / sr, e / sr; per = max(1, round(len(words) / 6 + 0.49)); k = len(words) / per; t = t0
        for i in range(per):
            g = words[round(i * k):round((i + 1) * k)]
            if not g: continue
            d = (t1 - t0) * sum(len(w) + 1 for w in g) / sum(len(w) + 1 for w in words)
            cues.append((t, t + d, " ".join(g))); t += d
    out_srt = out_srt or os.path.splitext(path)[0] + ".srt"
    open(out_srt, "w").write("\n".join(f"{i+1}\n{srt_time(s)} --> {srt_time(e)}\n{tx}\n" for i, (s, e, tx) in enumerate(cues)))
    return out_srt, cues


COLOR = {"clean": "eq=contrast=1.04:saturation=1.05", "warm": "eq=contrast=1.05:saturation=1.12,colorbalance=rs=.04:gs=.01:bs=-.04",
         "cool": "eq=contrast=1.05:saturation=1.05,colorbalance=rs=-.03:bs=.05", "punchy": "eq=contrast=1.12:saturation=1.2:gamma=0.97,unsharp=5:5:0.6"}


def conform_clip(c, i, td, W, H, fps):
    """one clip → normalised mp4 segment at W×H/fps with audio track (silent if none), speed/zoom/fades applied."""
    out = os.path.join(td, f"clip{i:03d}.mp4")
    if c["src"].startswith("#"):
        d = c.get("dur", 1.0)
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"color=c={c['src']}:s={W}x{H}:r={fps}:d={d}", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={d}",
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", out]); return out
    src = c["src"] if os.path.isabs(c["src"]) else os.path.join(ROOT, c["src"])
    p = probe(src); t_in, t_out = c.get("in", 0), c.get("out", p["duration"]); speed = c.get("speed", 1.0)
    vf = [f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=black"]
    if c.get("zoom"):   # smooth punch-in between from..to (clip-relative seconds), held after
        z = c["zoom"]; s, x, y = z.get("scale", 1.5), z.get("x", 0.5), z.get("y", 0.5); f0, f1 = z.get("from", 0), z.get("to", z.get("from", 0) + 1)
        prog = f"clip((t-{f0})/({f1}-{f0})\\,0\\,1)"; ease = f"(({prog})*({prog})*(3-2*({prog})))"   # commas escaped for the filter graph
        sc = f"(1+({s}-1)*{ease})"
        vf.append(f"scale=w=iw*{sc}:h=ih*{sc}:eval=frame,crop={W}:{H}:(iw-{W})*{x}:(ih-{H})*{y}")
    if c.get("punch"):   # static punch-in for jump cuts: {"scale": 1.12, "x": 0.5, "y": 0.42} (x/y = face position, 0–1)
        pz = c["punch"]; ps, px_, py_ = pz.get("scale", 1.12), pz.get("x", 0.5), pz.get("y", 0.42)
        vf.append(f"scale=iw*{ps}:ih*{ps},crop={W}:{H}:'min(max(iw*{px_}-{W}/2,0),iw-{W})':'min(max(ih*{py_}-{H}/2,0),ih-{H})'")
    if speed != 1.0: vf.append(f"setpts=PTS/{speed}")
    vf.append(f"fps={fps}")
    dur = (t_out - t_in) / speed
    if c.get("fade_in"): vf.append(f"fade=t=in:st=0:d={c['fade_in']}")
    if c.get("fade_out"): vf.append(f"fade=t=out:st={dur - c['fade_out']:.3f}:d={c['fade_out']}")
    if c.get("color"): vf.append(COLOR.get(c["color"], c["color"]))
    af = ["aresample=48000", "pan=stereo|c0=c0|c1=c1" if p["audio"] else None]
    if speed != 1.0: af.append(f"atempo={min(2.0, max(0.5, speed))}")
    if c.get("mute") or not p["audio"]: audio_in = ["-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={dur}"]; amap = "1:a"; af = ["anull"]
    else: audio_in = []; amap = "0:a"
    af = [x for x in af if x]
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(t_in), "-to", str(t_out), "-i", src, *audio_in, "-vf", ",".join(vf), "-af", ",".join(af) or "anull",
         "-map", "0:v", "-map", amap, "-t", f"{dur:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out])
    return out


def edit(spec_path):
    S = json.load(open(spec_path)); W, H = S.get("size", [1920, 1080]); fps = S.get("fps", 30)
    out = S["output"] if os.path.isabs(S["output"]) else os.path.join(ROOT, S["output"]); os.makedirs(os.path.dirname(out), exist_ok=True)
    td = tempfile.mkdtemp(prefix="edit_")
    clips = [conform_clip(c, i, td, W, H, fps) for i, c in enumerate(S["clips"])]
    # join (crossfades via xfade; cuts via concat)
    tr = S.get("transitions", "cut"); joined = os.path.join(td, "joined.mp4")
    if tr.startswith("fade") and len(clips) > 1:
        d = float(tr.split(":")[1]) if ":" in tr else 0.4
        durs = [probe(c)["duration"] for c in clips]
        fc, off, last_v, last_a = [], 0.0, "[0:v]", "[0:a]"
        for i in range(1, len(clips)):
            off += durs[i - 1] - d
            fc.append(f"{last_v}[{i}:v]xfade=transition=fade:duration={d}:offset={off:.3f}[v{i}]"); fc.append(f"{last_a}[{i}:a]acrossfade=d={d}[a{i}]")
            last_v, last_a = f"[v{i}]", f"[a{i}]"
        run(["ffmpeg", "-y", "-loglevel", "error", *sum([["-i", c] for c in clips], []), "-filter_complex", ";".join(fc), "-map", last_v, "-map", last_a,
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", joined])
    else:
        lst = os.path.join(td, "list.txt"); open(lst, "w").write("".join(f"file '{c}'\n" for c in clips))
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined])
    total = probe(joined)["duration"]
    # sound: original audio, optional narration, optional music (ducked under speech), loudness-normalised
    inputs, fc, mix = ["-i", joined], [], []
    polish = {"light": ",highpass=f=75,afftdn=nr=6:nf=-48,acompressor=threshold=-20dB:ratio=2:attack=12:release=180",
              "medium": ",highpass=f=80,afftdn=nr=10:nf=-45,acompressor=threshold=-22dB:ratio=2.5:attack=10:release=160"}.get(S.get("voice_polish"), "")
    fc.append(f"[0:a]aresample=48000{polish}[orig]"); mix.append("[orig]"); n = 1   # no gate, no RNNoise, no de-esser (artefacts)
    if S.get("voice"):
        v = S["voice"] if os.path.isabs(S["voice"]) else os.path.join(ROOT, S["voice"]); inputs += ["-i", v]
        fc.append(f"[{n}:a]aresample=48000,pan=stereo|c0=c0|c1=c0[voice]"); mix.append("[voice]"); n += 1
    speech = "[voice]" if S.get("voice") else "[orig]"
    if S.get("music"):
        m = S["music"]
        if m in ("ambient", "uplifting", "tense"):
            import c2v  # reuse the procedural music generator through a tiny temp project
            mp = os.path.join(td, "music.wav"); _music_bed(m, total + 1, mp)
        else: mp = m if os.path.isabs(m) else os.path.join(ROOT, m)
        inputs += ["-i", mp]
        fc.append(f"[{n}:a]aresample=48000,volume={S.get('music_volume', 0.3)}[m0]")
        if S.get("duck", True):
            fc.append(f"{speech}asplit=2[sA][sB]"); mix = [x if x != speech else "[sA]" for x in mix]
            fc.append("[m0][sB]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=500[music]")
        else: fc.append("[m0]anull[music]")
        mix.append("[music]"); n += 1
    fc.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,loudnorm=I={S.get('loudness', -16)}:TP=-1.5:LRA=11[a]")
    import captions as _cap
    vcol = [COLOR.get(S["color"], S["color"])] if S.get("color") else []
    master = os.path.join(td, "master.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(fc), "-map", "0:v", "-map", "[a]", *(["-vf", ",".join(vcol)] if vcol else []),
         "-c:v", "libx264" if vcol else "copy", *(["-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p"] if vcol else []), "-c:a", "aac", "-b:a", "192k", "-shortest", master])
    # B-roll / graphics OVER the speaker (the speech keeps playing): [{"src", "at", "dur", "pos": "full"|"pip", "in": 0}]
    if S.get("overlays"):
        ov_in, ov_fc, last = [], [], "[0:v]"
        for k, o in enumerate(S["overlays"], start=1):
            src = o["src"] if os.path.isabs(o["src"]) or o["src"].startswith("#") else os.path.join(ROOT, o["src"])
            ov_in += (["-loop", "1", "-t", str(o["dur"] + 1)] if re.search(r"\.(png|jpe?g|webp)$", src, re.I) else []) + ["-ss", str(o.get("in", 0)), "-i", src]
            at, d = o["at"], o["dur"]
            if o.get("pos", "full") == "pip":   # picture-in-picture card, top-right, 38 % wide, rounded by a white frame
                pw = int(W * 0.38) // 2 * 2
                ov_fc.append(f"[{k}:v]trim=0:{d},setpts=PTS-STARTPTS+{at}/TB,scale={pw}:-2,pad=iw+12:ih+12:6:6:white,fade=t=in:st={at}:d=0.2:alpha=1,format=yuva420p[o{k}]")
                xy = f"x=W-w-{int(W * 0.04)}:y={int(H * 0.06)}"
            else:
                ov_fc.append(f"[{k}:v]trim=0:{d},setpts=PTS-STARTPTS+{at}/TB,scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2[o{k}]")
                xy = "x=0:y=0"
            ov_fc.append(f"{last}[o{k}]overlay={xy}:enable='between(t,{at},{at + d})':eof_action=pass[b{k}]"); last = f"[b{k}]"
        m2 = os.path.join(td, "master_ov.mp4")
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", master, *ov_in, "-filter_complex", ";".join(ov_fc), "-map", last, "-map", "0:a",
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "copy", m2])
        master = m2
    # captions: {"16x9": "a.ass", "9x16": "b.ass"} (talk.py), or one .ass, or an .srt / "auto" (laid out per aspect here)
    cs, lang, words = S.get("captions"), S.get("lang", "en"), None
    if cs == "auto":
        speech_src = (S["voice"] if os.path.isabs(S["voice"]) else os.path.join(ROOT, S["voice"])) if S.get("voice") else joined
        srt_auto, _ = transcribe(speech_src, os.path.join(td, "auto.srt")); shutil.copy(srt_auto, os.path.splitext(out)[0] + ".srt"); words = _cap.srt_words(srt_auto)
    elif isinstance(cs, str) and cs.endswith(".srt"):
        words = _cap.srt_words(cs if os.path.isabs(cs) else os.path.join(ROOT, cs))
    def cap_for(aspect):
        if not cs: return None
        if isinstance(cs, dict):
            p = cs.get(aspect); return (p if os.path.isabs(p) else os.path.join(ROOT, p)) if p else None
        if words is not None: return _cap.make_ass(words, os.path.join(td, f"cap_{aspect}.ass"), lang, aspect)
        return cs if os.path.isabs(cs) else os.path.join(ROOT, cs)   # a single .ass for every aspect
    main = "16x9" if W > H else "9x16" if W < H else "1x1"
    fx = (S.get("reframe") or {}).get("x", 0.5) if isinstance(S.get("reframe"), dict) else 0.5
    def finish(src, dst, aspect, pre=None):
        vf = ([pre] if pre else []) + ([_cap.burn_filter(cap_for(aspect))] if cap_for(aspect) else [])
        if not vf: shutil.copy(src, dst); return
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-vf", ",".join(vf), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", dst])
    finish(master, out, main)
    if S.get("srt"): shutil.copy(S["srt"] if os.path.isabs(S["srt"]) else os.path.join(ROOT, S["srt"]), os.path.splitext(out)[0] + ".srt")
    print(out, f"{total:.1f}s")
    for ex in S.get("exports", []):
        if ex == main: continue
        base, ext = os.path.splitext(out); o = f"{base}_{ex}{ext}"
        if ex == "9x16":
            if S.get("reframe"):   # follow the speaker: crop a vertical window centred on the face
                pre = f"scale=-2:1920,crop=1080:1920:'min(max(iw*{fx}-540,0),iw-1080)':0"
            else:                  # vertical: blurred fill behind the centred video
                pre = "split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:5[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2"
        elif ex == "1x1": pre = f"crop=ih:ih:'min(max(iw*{fx}-ih/2,0),iw-ih)':0,scale=1080:1080"
        else: continue
        finish(master, o, ex, pre); print(o)
    shutil.rmtree(td, ignore_errors=True); return out


def _music_bed(mood, dur, out):
    """procedural bed via c2v.cmd_music on a throwaway project dir."""
    import c2v, json as _j
    td = tempfile.mkdtemp(prefix="bed_"); os.makedirs(os.path.join(td, "build", "audio"))
    _j.dump({"title": "bed", "music": mood, "scenes": []}, open(os.path.join(td, "script.json"), "w"))
    _j.dump({"scenes": {}, "total": dur}, open(os.path.join(td, "build", "timings.json"), "w"))
    c2v.cmd_music(td); shutil.move(os.path.join(td, "build", "audio", "music.wav"), out); shutil.rmtree(td, ignore_errors=True)


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    if a[0] == "probe": print(json.dumps(probe(a[1]), indent=1))
    elif a[0] == "transcribe": print(transcribe(a[1])[0])
    else: edit(a[0])
