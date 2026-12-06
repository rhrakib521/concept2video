#!/usr/bin/env bash
# One-time setup of the engine itself on a fresh machine (rendering, captions, editing). Run from the concept2video folder.
# Chromium: set CHROME_PATH (cloud sessions: /opt/pw-browsers/chromium). The voice/ASR venv is engine/setup_indicf5.sh.
set -e
pip install -q playwright soundfile scipy fonttools brotli "opencv-python-headless<5"   # OpenCV 5 dropped the Haar face detector
mkdir -p vendor && cd vendor && [ -f package.json ] || npm init -y >/dev/null
npm install --no-audit --no-fund three gsap world-atlas topojson-client lucide-static @iconify-json/fluent-emoji-flat @iconify-json/fluent-emoji \
  @fontsource/fredoka @fontsource/nunito @fontsource/hind-siliguri @fontsource/inter
cd .. && ls engine/fonts/*.ttf >/dev/null 2>&1 && echo "caption fonts present" || echo "caption fonts missing: restore engine/fonts/*.ttf from the bundle"
echo "OK. Render with: CHROME_PATH=/opt/pw-browsers/chromium python3 engine/c2v.py all projects/<p>"
