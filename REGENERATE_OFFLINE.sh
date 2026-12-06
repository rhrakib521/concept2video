#!/usr/bin/env bash
# Rebuild the video from the saved Brian (ElevenLabs) audio lines. No ElevenLabs key or credits needed.
# Needs: python3 (numpy soundfile playwright scipy), ffmpeg, node, Chrome/Chromium (set CHROME_PATH), and `npm install` in vendor/.
# Edit projects/bn-solar-savings/scenes/*.js to change visuals freely. Changing a narration line changes its cache key,
# so that line needs a new voice take (credits); every unchanged line is reused from build/audio/cache.
set -e
cd "$(dirname "$0")"
export C2V_OFFLINE=1
python3 engine/c2v.py all "${1:-projects/bn-solar-savings}"
