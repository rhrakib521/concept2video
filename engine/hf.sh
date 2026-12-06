#!/usr/bin/env bash
# HyperFrames (HeyGen, Apache-2.0) wrapper: pinned version, telemetry OFF, cloud Chromium. Use instead of bare `npx hyperframes`.
#   engine/hf.sh init projects/<p>/hf --skip-skills        scaffold a blank HTML/GSAP composition
#   engine/hf.sh add <block>   (run inside the project)    pull a catalog block/component (210 blocks, 239 components)
#   engine/hf.sh check --json | lint | snapshot --at 1,3  validate and look at frames (read the PNGs)
#   engine/hf.sh render --quality draft|looks|delivery -o out.mp4
# Then use the mp4 as a clip/overlay in engine/edit.py (see README "HyperFrames lane").
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
export HYPERFRAMES_BROWSER_PATH="${HYPERFRAMES_BROWSER_PATH:-${CHROME_PATH:-/opt/pw-browsers/chromium}}"
exec npx -y hyperframes@0.10.15 "$@"
