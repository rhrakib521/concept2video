#!/usr/bin/env python3
"""Background removal (rembg, MIT) -> transparent PNG, for product/people cutouts in scenes and B-roll.
  python3 engine/cutout.py <image> [more images] [--out DIR] [--model u2net|isnet-general-use|u2netp|isnet-anime|birefnet-general]
Writes <name>.cutout.png (RGBA) next to the input (or into --out). Runs rembg from ~/rembg-venv (CPU).
First use of a model downloads its weights (~170 MB for u2net) to ~/.u2net.
Use the PNG in a scene: k.prop / k.card(<img src=...>) or <img> in a toon/3D scene; for talking heads use it as an overlay."""
import argparse, os, subprocess, sys
PY = os.path.expanduser("~/rembg-venv/bin/python")
WORK = r'''
import sys, os
from rembg import remove, new_session
model, out = sys.argv[1], sys.argv[2]
s = new_session(model)
for src in sys.argv[3:]:
    d = out or os.path.dirname(os.path.abspath(src)); os.makedirs(d, exist_ok=True)
    dst = os.path.join(d, os.path.splitext(os.path.basename(src))[0] + ".cutout.png")
    open(dst, "wb").write(remove(open(src, "rb").read(), session=s)); print(dst)
'''
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("images", nargs="+"); ap.add_argument("--out", default=""); ap.add_argument("--model", default="u2net")
    a = ap.parse_args()
    if not os.path.exists(PY): sys.exit("rembg venv missing: uv venv -p 3.11 ~/rembg-venv && uv pip install -p ~/rembg-venv/bin/python 'rembg[cpu,cli]' pillow")
    sys.exit(subprocess.run([PY, "-c", WORK, a.model, a.out, *a.images]).returncode)
