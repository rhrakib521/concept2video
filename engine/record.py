#!/usr/bin/env python3
"""Scripted screen recording of a web app → clean MP4 + action log (for zooms, spotlights and a synthetic cursor).

  python3 engine/record.py <project> <steps.json> [--out name]

steps.json:
{ "url": "https://app.example.com/login",      # or a local file: "file:projects/<p>/mock/index.html"
  "viewport": [1600, 1000], "fps": 30, "scale": 1, "color_scheme": "light",
  "cookies": [...], "storage": {"token": "..."},     # optional: log in without typing
  "steps": [
    {"wait": 1.2},
    {"click": "text=Orders", "wait": 0.8},
    {"type": "#search", "text": "Chicken biryani", "delay": 0.06},
    {"hover": ".order-row:first-child"},
    {"scroll": 600, "wait": 0.6},
    {"press": "Enter"},
    {"goto": "https://…"},
    {"mark": "orders-open"}                           # named timestamp for the scene to zoom at
  ] }

Output: projects/<p>/footage/<name>.mp4 (constant fps) and <name>.json
        {"duration", "cursor": [{"t","x","y","click"}] (fractions of the frame), "marks": {"name": t}}
Real-time capture via Playwright's recorder (so CSS transitions and page animations play naturally), then ffmpeg
normalises it to a constant frame rate. The cursor is not in the pixels; scenes draw it from the log (k.screen cursor:).
"""
import os, sys, json, time, subprocess, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--font-render-hinting=none", "--hide-scrollbars"]


def record(proj, spec, name=None):
    from playwright.sync_api import sync_playwright
    pdir = proj if os.path.isabs(proj) else os.path.join(ROOT, proj)
    od = os.path.join(pdir, "footage"); os.makedirs(od, exist_ok=True)
    name = name or os.path.splitext(os.path.basename(spec))[0].replace(".steps", "")
    S = json.load(open(spec))
    W, H = S.get("viewport", [1600, 1000]); fps = S.get("fps", 30)
    url = S["url"]
    if url.startswith("file:"): url = "file://" + os.path.abspath(os.path.join(ROOT, url[5:]))
    out = os.path.join(od, name + ".mp4")
    cursor, marks = [], {}
    state = {"x": 0.5, "y": 0.55, "t0": None}
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as td:
        b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=CHROME_ARGS)
        ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=S.get("scale", 1), color_scheme=S.get("color_scheme", "light"),
                            record_video_dir=td, record_video_size={"width": W, "height": H})
        if S.get("cookies"): ctx.add_cookies(S["cookies"])
        pg = ctx.new_page(); pg.set_default_timeout(15000)
        if S.get("storage"):
            pg.goto(url); pg.evaluate("(kv) => { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }", S["storage"])
        pg.goto(url, wait_until="networkidle")
        pg.mouse.move(state["x"] * W, state["y"] * H)
        state["t0"] = time.time()
        now = lambda: round(time.time() - state["t0"], 3)

        def log(click=False): cursor.append({"t": now(), "x": round(state["x"], 4), "y": round(state["y"], 4), "click": click})

        def move_to(sel, secs=0.45):
            box = pg.locator(sel).first.bounding_box()
            if not box: return
            log()
            tx, ty = (box["x"] + box["width"] / 2) / W, (box["y"] + box["height"] / 2) / H
            steps = max(6, int(secs * 30)); x0, y0 = state["x"], state["y"]
            for i in range(1, steps + 1):
                u = i / steps; e = u * u * (3 - 2 * u)
                pg.mouse.move((x0 + (tx - x0) * e) * W, (y0 + (ty - y0) * e) * H); time.sleep(secs / steps)
            state["x"], state["y"] = tx, ty; log()

        log(); time.sleep(S.get("lead", 0.8))
        for st in S["steps"]:
            if "wait" in st and len(st) == 1: time.sleep(st["wait"]); continue
            if "mark" in st: marks[st["mark"]] = now(); continue
            if "click" in st:
                move_to(st["click"]); log(True); pg.mouse.down(); time.sleep(0.08); pg.mouse.up(); time.sleep(st.get("wait", 0.6))
            elif "hover" in st:
                move_to(st["hover"]); time.sleep(st.get("wait", 0.5))
            elif "type" in st:
                move_to(st["type"]); log(True); pg.mouse.down(); time.sleep(0.08); pg.mouse.up(); time.sleep(0.15)
                for ch in st["text"]: pg.keyboard.type(ch); time.sleep(st.get("delay", 0.07))
                time.sleep(st.get("wait", 0.5))
            elif "press" in st:
                pg.keyboard.press(st["press"]); time.sleep(st.get("wait", 0.5))
            elif "scroll" in st:
                for i in range(12): pg.mouse.wheel(0, st["scroll"] / 12); time.sleep(0.03)
                time.sleep(st.get("wait", 0.4))
            elif "goto" in st:
                pg.goto(st["goto"], wait_until="networkidle"); time.sleep(st.get("wait", 0.8))
            elif "eval" in st:
                pg.evaluate(st["eval"]); time.sleep(st.get("wait", 0.3))
        log(); time.sleep(S.get("tail", 1.0)); t_end = now()
        vid = pg.video; ctx.close(); b.close()
        webm = vid.path()
        # the recorder starts a little before our t0: measure the offset and cut it off so t=0 in the mp4 == t0
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", webm], capture_output=True, text=True).stdout.strip() or 0)
        off = max(0.0, dur - t_end)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{off:.3f}", "-i", webm, "-vf", f"fps={fps},scale={W}:{H}:flags=lanczos,format=yuv420p",
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-movflags", "+faststart", out], check=True)
    meta = {"duration": round(t_end, 3), "fps": fps, "viewport": [W, H], "cursor": cursor, "marks": marks}
    json.dump(meta, open(os.path.join(od, name + ".json"), "w"), indent=1)
    print(out, f"{meta['duration']}s", "marks:", marks)
    return out, meta


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    nm = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else None
    record(a[0], a[1], nm)
