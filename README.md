> **Voice clips are not in git.** They live on Rakib's own computer, in `voices/` of his local folder `D:\E DRIVE\AI Video Editing\concept2video` (gitignored). A new session must fetch them before any Bangla voice work. See START.md step 4.

# concept2video

Turn a concept into a finished 2–4 minute narrated explainer video: real-time 3D (Three.js), motion graphics (GSAP), neural voiceover (Kokoro TTS), burnt-in captions, a generated music bed, and a final loudness-normalized MP4 + SRT.

```
concept ──► script.json ──► tts ──► scene modules ──► stills (review) ──► render ──► music ──► assemble ──► video.mp4 + .srt
             (narration       (voice +   (one JS file      (full-size        (headless   (procedural  (concat, duck
              as cue lines)    timings)   per scene)        check frames)     Chrome)     ambient)     music, -16 LUFS)
```

## Layout

```
concept2video/
  engine/
    c2v.py        pipeline CLI (tts | stills | render | music | assemble | all)
    kit.js        the toolkit every scene uses (3D, text, labels, camera, globe, charts…)
    kit.css       typography and overlay styles
    player.html   loads one scene; exposes window.__seek(t) for frame-exact rendering
  vendor/         npm: three, gsap, world-atlas, topojson-client, lucide-static
  models/         kokoro-v1.0.onnx, voices-v1.0.bin (from GitHub releases)
  projects/<slug>/
    script.json   title, voice, theme, scenes[] with narration lines
    scenes/*.js   one module per scene
    build/        audio, timings.json, stills, per-scene mp4s (cached by content hash)
    <slug>.mp4    final video   <slug>.srt   captions
```

## Setup (once per machine)

```bash
pip install kokoro-onnx soundfile playwright numpy sherpa-onnx scipy
cd vendor && npm init -y && npm install three gsap world-atlas topojson-client lucide-static @iconify-json/fluent-emoji-flat @iconify-json/fluent-emoji @fontsource/fredoka @fontsource/nunito
cd ../models
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
B=https://github.com/k2-fsa/sherpa-onnx/releases/download     # voice cloning + checking
curl -L $B/tts-models/sherpa-onnx-zipvoice-distill-int8-zh-en-emilia.tar.bz2 | tar xj
curl -LO $B/vocoder-models/vocos_24khz.onnx && curl -LO $B/tts-models/lexicon-en-us.txt
curl -L $B/asr-models/sherpa-onnx-whisper-tiny.en.tar.bz2 | tar xj
curl -L $B/asr-models/sherpa-onnx-whisper-base.en.tar.bz2 | tar xj
curl -L $B/tts-models/sherpa-onnx-zipvoice-distill-zh-en-emilia.tar.bz2 | tar xj   # full-precision clone model (smoother narrator)
# needs ffmpeg and Google Chrome (or set executable_path in c2v.py to your Chromium)
```

On a machine **with a GPU**, remove the swiftshader flags from `CHROME_ARGS` in `c2v.py` and set `"render": {"scale": 1, "msaa": 4}` in script.json — renders run 20–50× faster (near real time). On a CPU-only box (2 cores) expect ~2 fps at scale 0.75 ≈ 35 min for 2 minutes of video.

## Narrator (default: pre-trained)

**House narrator (English): Google Chirp 3 HD Sadaltager** (`"voice": "chirp:Sadaltager"` in config.json, since 2026-12-08; free for the first 1 million characters a month). It signs in with `GOOGLE_TTS_API_KEY`, or a service-account JSON in `GOOGLE_APPLICATION_CREDENTIALS`, or (cloud) a network secret on `texttospeech.googleapis.com` with header `X-Goog-Api-Key`; `c2v.py voice-route <project>` checks the sign-in. Per-line `"tone"` uses `chirp_tones` (speed and ending). Offline fallback: Kokoro `am_michael` at `voice_speed` 1.2. With an Azure key, `"voice": "azure:en-US-AndrewMultilingualNeural"` gives a more natural English narrator. **Bangla narrator:** `indicf5:bn_male_ref` (IndicF5 cloned from Rakib's own recording, free and local; see `HANDOFF.md`); see `formats/bangla-story.md`. Rakib chose a pre-trained voice over his clone. It is clean, with no post-processing, at about 195 wpm in-line and 170–190 wpm overall.
- Of the male voices tested, it is the only one that said "Never outshine the master" clearly. Fenrir and Puck slurred it.
- Run a Whisper check per line after `tts`: misheard brand words get a `say` override or a `brands` entry (e.g. Periscale → "Perry-scale").
- Rephrase lines that blur ("kitchen and counter" → "kitchen, counter"; "Mark it" → "Tap").
- For acronyms, use `{"text": "AI", "say": "A I"}` so captions stay clean.
- The TTS cache keys on the spoken text, after brand replacements, so changing a pronunciation regenerates that line.

## Your own voice (cloned)

> **Not for Rakib's videos (his rule, updated 2026-12-08):** English = Google Chirp 3 HD Sadaltager, Bangla = IndicF5 with his own clip. Never use ZipVoice, Chatterbox or CosyVoice2. This section documents the old clone tooling only.

**Clone voice `clone:rakib_el`** (optional; set `"voice": "clone:rakib_el"`). It is cloned from Rakib's ElevenLabs preview. The profile has `"model": "fp32"`, `"ref_tempo": 1.3` and `"post": {"clean": true, "room": 0.07}`:
- **Speed comes from the reference.** The reference clip is sped up 1.3× (pitch kept), so the model talks at about 205 wpm on its own. Nothing is time-stretched afterwards.
- ZipVoice's own `speed` above 1.0 cuts sentences off. Stretching the output with atempo (WSOLA) left a metallic edge.
- **Full-precision model** (`sherpa-onnx-zipvoice-distill-zh-en-emilia`, 635 MB): less buzz and grain than the int8 build. Without it, the voice falls back to int8.
- **Smooth finish:**
  - level the take, then a gentle FFT de-noise
  - +1.5 dB warmth at 180 Hz, −2.5 dB at 3.3 kHz (harshness), −3 dB at 6.8 kHz (sizzle), soft low-pass at 10.5 kHz
  - gentle 2:1 compression, then 7% small-room air
- **No RNNoise, no noise gate, no de-esser.** Those caused the "electrical" distortion Rakib heard: the gate clicked on word onsets, and RNNoise warbled.
- Each take is checked with Whisper base.en after the finish. Up to 6 takes are made and the clearest is kept.
- Use `sentence_gap` 0.12, `lead` 0.22 and `tail` 0.4 (≈195 wpm overall). A `ref_tempo` of 1.42 blurred words ("outshine", "people"); 1.3 keeps every word clear.
- Some names (e.g. Molière, "Greene's book") don't come through clearly. Keep them on screen, or rephrase ("…, by Robert Greene").
- The original `clone:rakib` stays raw (no `post`).


```bash
python3 engine/c2v.py voice-add rakib my-recording.m4a            # auto-picks 8–18 s of clean speech + transcribes it
python3 engine/c2v.py voice-add rakib clip.m4a --text "exact words" # for a ≤20 s clip, give the exact transcript
python3 engine/c2v.py voice-test rakib                              # → voices/rakib/test.wav (listen before using)
python3 engine/c2v.py voice-default rakib                           # every script without "voice" now uses it
python3 engine/c2v.py voice-export rakib    # → voices/rakib/profile.portable.json (text; keep it in the claude.ai Project)
python3 engine/c2v.py voice-import profile.portable.json   # restore on a fresh machine
```
A script can also pick it explicitly: `"voice": "clone:rakib"`. Profiles live in `voices/<name>/` (`ref.wav` + `profile.json`).
Cloning uses ZipVoice (sherpa-onnx, zero-shot). Each generated line is transcribed by Whisper and regenerated (up to 3 tries) if words are missing.

Enrolment keeps the recording **raw** (no denoise/EQ/level change, natural pauses kept) and stores the untouched original as `source.*`; add `clean=True` in `voices.add_voice` only for noisy recordings.

**Best reference recording:** 20–60 s, natural explainer-style talking (not reading flatly), quiet room, phone ~20 cm away, no music, no other voices. The clone copies whatever is in the reference — echo, noise, mumbling and pace included.
Tune in `profile.json`: `speed` (0.9–1.1), `num_steps` (8 default; 12 = slightly cleaner, slower).

### Bangla narration in the same voice
Set `"lang": "bn"` in script.json (voice must be a clone, e.g. `"voice": "clone:rakib"`) and write the narration in Bangla script.
Pipeline: Bangla text → Coqui VITS Bangla model (`models/vits-coqui-bn-custom_female`, supplies the words only) → **kNN-VC** voice conversion, which rebuilds every frame out of the speaker's own recording (`voices/<name>/source.*`). Result: the speaker's male/female timbre and pitch; rhythm comes from the Bangla model.
- The Bangla model has no digits: write numbers as Bangla words (use a line's `"say"` field when captions should show digits).
- Captions/titles/labels use Hind Siliguri for Bangla glyphs automatically.
- `profile.json`: `bn_speed` (default 0.95).
- English can get the same treatment: `"en_polish": "knn"` in `profile.json` runs the cloned English through kNN-VC too (closer timbre, 16 kHz bandwidth).

kNN-VC setup (MIT, github.com/bshall/knn-vc; needs torch + torchaudio from PyPI):
```bash
git clone --depth 1 https://github.com/bshall/knn-vc vendor/knn-vc
mkdir -p models/knnvc && cd models/knnvc
curl -LO https://github.com/bshall/knn-vc/releases/download/v0.1/WavLM-Large.pt
curl -LO https://github.com/bshall/knn-vc/releases/download/v0.1/prematch_g_02500000.pt
cd .. && curl -L https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-coqui-bn-custom_female.tar.bz2 | tar xj
cd ../vendor && npm install @fontsource/hind-siliguri
```

## Video types this engine makes

| Type | Length | Built from | Where it's described |
|---|---|---|---|
| **Bangla story video** | 1–20 min | `"style": "toon"`, `"lang": "bn"`: Bangladeshi characters and places, story-led (see `formats/bangla-story.md`) | `examples/bn-story-solar/` |
| **English story video** | 1–20 min | `"style": "toon"`: story-led, characters with a conflict (see `formats/english-story.md`) | `examples/law-1-toon/` |
| **Cartoon explainer (default)** | 1–4 min | `"style": "toon"`: bright flat illustration, cartoon characters with faces/gestures, real-world settings, emoji props, bold text, SFX, a new shot every 2–5 s | "Cartoon style" below, `engine/toon.js` |
| 3D concept explainer | 2–4 min | 3D + motion scenes (Three.js), narration; abstract/scientific topics | this README (above) |
| SaaS product demo | 60–150 s | **recorded footage** of the web app in a device frame + zooms, spotlights, synthetic cursor, narration | `engine/record.py`, `k.screen()` |
| SaaS launch video | 30–75 s | logo reveal, feature tiles, big type, product shots, CTA; beat-synced flashes | `k.logo() k.featureGrid() k.cta() k.flash()` |
| Edit of supplied footage | any | cut list → conform, zoom, crossfades, narration, music ducking, auto-captions, colour, 9:16/1:1 exports | `engine/edit.py` |
| **Product unveiling (agency)** | 30–75 s | music-led, cut on the beat (`music_file` / `beat_sync`), silent type cards, logo reveal, screens, CTA | `formats/product-unveil.md` |
| **Talking-head edit (bn/en)** | any | pause/filler cuts, punch-ins, word-highlight captions, lower third, B-roll overlays, face-centred 9:16 | `engine/talk.py`, `formats/talking-head-edit.md` |

**Five production formats** each have a guide in `formats/`, a skill in `skills/` and a template in `templates/`: Bangla story, English professional story, SaaS explainer, product unveiling, talking-head edit.

### Engine additions (Nov 2026)
- `"style"` per scene overrides the video's style (mix toon and 3D scenes).
- `"theme": "daylight"` is a bright 3D-kit theme for SaaS and launch films.
- `k.screen()` takes screenshots (png/jpg/webp/svg) as well as video. Measure targets with `python3 engine/locate.py <page|url> "<selector>" --shot out.png`.
- Kit text supports `*accent*` and `|` like toon's `k.big`.
- **Music mode:**
  - `"music_file": "assets/x.mp3"`: tempo and downbeat are detected automatically; override with `"bpm"`/`"beat_offset"`.
  - `"beat_sync": true` uses the generated bed instead.
  - Scenes end on beats.
  - Silent cues: `{"text": "…", "silent": true, "beats": 2}`.
  - `k.beat(i)` and `k.beats` are available in scenes.
- **Talking heads:** `python3 engine/talk.py transcribe|align|plan`, then `edit.py`. Bangla captions burn with complex shaping (`engine/captions.py`, fonts in `engine/fonts/`).
- **Setup:** `engine/setup_tools.sh` (render/edit deps) and `engine/setup_indicf5.sh` (voice + speech-recognition venv).

### Recording a product (screen footage)
```bash
python3 engine/record.py projects/<p> projects/<p>/footage/orders.steps.json --out orders
```
`steps.json` = url (live app, staging, or `file:projects/<p>/mock/index.html` for a built mock) + viewport + scripted steps
(`click`, `type`, `hover`, `scroll`, `press`, `goto`, `wait`, `mark`). Output: `footage/orders.mp4` (constant fps) and
`footage/orders.json` with `marks` (named timestamps) and `cursor` (the pointer path, with clicks). Use `"scale": 2` for crisp zooms.
For a logged-in app pass `cookies` or `storage` in steps.json (ask the user for a staging login; never record real customer data).
No app yet? Build a realistic mock page in `projects/<p>/mock/` (see `projects/saas-demo/mock/index.html`).

### Using footage in a scene
```js
const meta = await (await fetch('/projects/<p>/footage/orders.json')).json();
const scr = k.screen('/projects/<p>/footage/orders.mp4', { w: 0.6, x: 0.56, y: 0.52, url: 'app.example.com', cursor: meta.cursor,
  anchors: [{ t: cue(0, 0.2), v: 0 }, { t: cue(1), v: meta.marks.kpis }, { t: cue(1, 1.4), v: meta.marks.kpis } /* hold */, …] });
k.zoom(scr, k.clipAt(scr, click.t) - 1.2, { x: click.x, y: click.y, scale: 1.7 });      // punch in on a recorded click
k.spot(scr, { at, out, x: click.x, y: click.y, w: 0.06, h: 0.05, label: 'Accept' });        // highlight ring
```
`anchors` pin clip moments to narration cues (same `v` twice = freeze) so the footage never runs ahead of the voice.
`k.clipAt(scr, clipTime)` converts a footage moment into scene time for zooms/chips. Keep the screen ≤ 0.64 wide so captions stay clear.

### Editing supplied footage
```bash
python3 engine/edit.py projects/<p>/edit.json      # see the docstring in engine/edit.py for the full edit-list format
python3 engine/edit.py transcribe clip.mp4          # English speech → .srt (for captions or finding cut points)
python3 engine/edit.py probe clip.mp4
```
Clips can mix the user's files and rendered scenes (`projects/<p>/build/scenes/*.mp4`), so an explainer can open with a real
screen recording and cut to 3D. Transitions: `cut` or `fade:0.4`. `captions: "auto"` captions the narration track when a `voice` is given.

## Make a video

```bash
python3 engine/c2v.py tts      projects/my-video          # voice + timings (prints total length)
python3 engine/c2v.py stills   projects/my-video 03_x 2,6  # look at frames before rendering
python3 engine/c2v.py render   projects/my-video          # only changed scenes re-render
python3 engine/c2v.py music    projects/my-video
python3 engine/c2v.py assemble projects/my-video
# or: python3 engine/c2v.py all projects/my-video
```
Live preview of a scene in a browser: serve the folder (`python3 -m http.server`) and open
`/engine/player.html?p=projects/my-video&s=01_hook&play=1`.

## script.json

| key | meaning |
|---|---|
| `voice` | `clone:<name>` for a cloned voice profile, or a Kokoro voice: `af_heart` (warm female, best), `am_michael`, `am_fenrir`, `bf_emma` (British), `bm_george` (British male)… |
| `speed` | 0.9–1.1 |
| `theme` | `midnight`, `ember`, `forest`, `violet` |
| `brand` | `{ "name": "MITA", "colors": ["#hex", …] }` overrides accent colors and shows a corner wordmark |
| `captions` | `true`/`false` (burnt in; an .srt is always written) |
| `style` | `toon` (2D cartoon, default for explainers) or omit for 3D |
| `music` | `playful`, `upbeat`, `curious` (bright, for toon) · `ambient`, `uplifting`, `tense` (pads) · `none`; `music_volume` 0.2–0.4 |
| `sfx_volume` | toon sound effects (pops, whooshes, stamps…) 0.3–0.5; `"sfx": false` to mute |
| `sentence_gap`, `lead`, `tail` | silence between lines / before / after a scene (toon: 0.3, 0.35, 0.6) |
| `render` | `{ "scale": 0.75, "msaa": 2 }` CPU; `{ "scale": 1, "msaa": 4 }` GPU |
| `scenes[].narration` | list of lines; each line is a **cue** scenes animate against. A line can be `{ "text", "say", "pause" }` (`say` = pronunciation override) |

Pacing: 150–165 spoken words per minute (never set `speed` below 1.0: 0.89 gave 109 wpm and felt sluggish) → 2 min ≈ 300 words, 3 min ≈ 460. Scenes are 15–30 s, but **the picture changes every 2–5 s** (new shot, cut, zoom or big text). Hook in the first 5 s, no logo intro.

## Cartoon style (`"style": "toon"`)

What the research on high-retention explainers (TED-Ed, Kurzgesagt-style channels, animated book summaries) says, and how this style follows it:
- **A new visual every 2–5 s** (median shot ≈ 3.6 s; the opening runs faster) → each scene is a run of `k.shot()`s cut on words (`k.word(i, 'word')`).
- **Hook within 5 s**: open on the most dramatic moment, not a title card.
- **Bright, limited, consistent palette** with clear focal points; characters people recognise from shot to shot.
- **Real-life scenarios**: people in rooms, offices, palaces, streets, rather than abstract shapes.
- **Clean voice at ~150–165 wpm**, with sound design under every entrance (pops, whooshes, stamps).
- **Word-highlight captions** (3–7 words), key terms coloured.

```js
export default async function (k) {
  const { cue, word } = k;
  const t1 = word(0, 'A man'), t2 = cue(1);                       // cut points on spoken words
  k.shot(0, t1, { bg: { name: 'palace' }, push: 0.08 }, () => {    // establishing shot, slow push-in
    k.fireworks(0.5, { x: 0.25, y: 0.22 });
    k.sticker('17 August 1661', { at: 0.25, y: 0.1, icon: 'spiral-calendar' });
  });
  k.shot(t1, t2, { bg: { name: 'palace' }, zoom: 1.35, focus: [960, 640], trans: 'pop' }, () => {
    const host = k.char('noble', { x: 0.5, y: 0.98, scale: 1.25, mood: 'grin', at: t1 + 0.1 });
    host.glow(t1 + 0.2, { size: 760 }); host.cheer(t1 + 0.6, 1.8);
    k.big('The *most spectacular*|party in France', { at: t1 + 0.5, y: 0.2, size: 92 });
  });
}
```

| call | does |
|---|---|
| `k.shot(from, to, {bg, trans, zoom, focus, push}, build)` | a panel with its own camera; `trans`: `cut` `pop` `slide` `wipe` `iris` `zoom` |
| `k.bg(name, opts)` | `village` (`time:'dusk'`), `shop` (`dark:true` load-shedding, `night:true`, `solar:true`, `sign:'…'`), `board` (chalkboard), `restaurant` (`counter:true`), `kitchen`, `palace` (`time:'day'`), `hall` (`throne:true`), `office`, `prison`, `study`, `sky`, `night`, `space`, `solid` (`color`, `pattern: rays/dots/grid`) |
| `k.char(cast or spec, {x, y, scale, face, mood, at, enter})` | cast: `chacha rafi apa hijabi bhai boy owner chef waiter cashier diner diner2 king noble guard boss worker woman scholar guest`, or a spec `{skin, outfit: robe/coat/suit/dress/casual, color, hair: short/long/wig/bald, hairColor, hat: crown/tricorn/chef/tupi, outfit also panjabi/saree (color2 = saree border), hair also hijab, apron: color, mustache, beard, glasses}` |
| character methods | `.enter(at,'pop'/'left'/'right')` `.exit` `.walk(at,x,dur)` `.move(at,{x,y,scale})` `.mood(at, neutral/happy/grin/angry/shock/sad/smug/worried)` `.talk(from,to)` `.wave` `.point` `.cheer` `.jump` `.shake` `.tilt` `.look` `.arms(at,L,R)` `.say(at,text)` `.glow(at,{color,size,to})` `.scaleTo` |
| `k.prop(name, {x, y, size, at, anim: pop/drop/slide, screen})` | any of 3,000+ Fluent Emoji (MIT): `crown`, `money-bag`, `light-bulb`, `chart-increasing`, `locked`, `trophy`… |
| `k.big(text, {at, y, size, anim: words/slam})` | bold outlined text; `*word*` yellow, `*r:word*` red, `*b:*` blue, `*g:*` green, `|` new line |
| `k.ledger(title, [[label, value, 'good'/'bad']], {x, y, w, at})` | হিসাব card: rows tick in one by one (use on the `board` background) |
| `k.sticker`, `k.stamp`, `k.card(html)` | label tag with icon · rubber stamp slam (with shake) · white card |
| `k.fireworks`, `k.confetti`, `k.rays`, `k.arrow`, `k.flash`, `k.shake`, `k.cam`, `k.cut` | effects and camera |
| `k.device(html, {kind: phone/tablet/monitor, x, y, w, at, out, size})` | product screen mock-up; style the UI with `.ui-bar .ui-row .ui-btn .ui-cols .ui-col .ui-tk .ui-msg` (see `examples/periscale-restaurants/scenes/ui.js`) |
| `k.sfx(at, type)` | `pop tick whoosh swoosh thud stamp boing ding shimmer boom confetti crowd` (most calls add their own) |

Example: `examples/law-1-toon/` (30 s, two scenes, 17 shots). Renders at ~7 fps on CPU, about 4× faster than the 3D style.

## Variety engine (looks · worlds · cast · director)

Every video should look different from the last. Four layers make that cheap, and all of it is seeded, so a seed is repeatable and a new seed is a new design:

| layer | what changes | where |
|---|---|---|
| **look** | art direction: colour grade, texture, ink colour, sticker/card/caption/headline style. `sunny` (original), `paper`, `comic`, `pastel`, `retro`, `candy`, `lagoon` | `"look"` in script.json (or `C2V_LOOK=comic` to preview), CSS in `toon.css`, metadata in `looks.json` |
| **worlds** | 21 backgrounds: 14 originals plus 7 new: `paddy` (rice field + canal + pump hut, `solar:true`), `river` (boat), `bazaar`, `city`, `home`, `rooftop` (`solar:true`), `school`; most take `time: 'day'\|'dusk'\|'night'` | `engine/toon_bg2.js` (`k.bg('paddy', {time:'dusk'})`) |
| **cast** | people generated per video: different skin, outfit and colours for an elder, a man, a woman (saree), a girl, a shopkeeper, a boss, a kid; protagonist gender inferred from the story | `director.py` `ROLES` |
| **recipes** | scene types a storyboard can call: `slam` `scene` `closeup` `quote` `crowd` `ledger` `flow` `compare` `phone` `chart` | `engine/recipes.js` |

```bash
python3 engine/c2v.py plan    projects/my-video --seed 7            # director: narration -> varied storyboard (look auto-picked from the seed)
python3 engine/c2v.py plan    projects/my-video --seed 8 --look retro --force
C2V_FAKE_TTS=1 python3 engine/c2v.py preview projects/my-video      # silent animatic (no voice cost, ~2 min for 30 s) to judge the design
python3 engine/c2v.py all     projects/my-video                      # real voice, render, music, assemble
```
`plan` writes `scenes/NN.json` (one beat per narration line: `{line, recipe, ...}`) plus a two-line `NN.js`. **Edit the JSON freely**: change a recipe, props, text, background or who speaks. Files that were hand-written (do not start with `// generated by director`) are never overwritten without `--force`. Optional hints in script.json: `"look"`, `"seed"`, `"setting": "paddy"`, `"cast": [{"id":"main","role":"woman"}]`, and per line `{"text": "...", "beat": {"recipe": "ledger", "rows": [...]}}`.
What the director infers from Bangla text: a number phrase (`পাঁচ হাজার টাকা`) becomes a headline or a parsed ledger row, `?` becomes a character asking, three or more known objects with `থেকে/যায়/তারপর` become a flow diagram, `কিন্তু/হঠাৎ` becomes a shock slam, `আগে ... এখন` becomes a before/after split, `অ্যাপ/মোবাইল` becomes a phone mock-up, `ক্রেতা/ভিড়` becomes a crowd; mood from negative/positive words; the place from words like `ধান/জমি` (paddy), `নদী` (river), `বাজার` (bazaar), `ছাদ` (rooftop). Consecutive scenes never share a world.
**Rule for new videos:** pick a new seed and look each time (never reuse the last video's look), preview the animatic, then hand-tune the storyboard before spending voice time. Everything stays bright; the looks never go dark.

**Added 2026-11-30 (OPEX solar story):** backgrounds `apartment` (street view of a building, `floors` ≤ 7, `solar:true` puts panels on the roof, `time`) and `aerial` (top-down neighbourhood rooftops, `solar:true`); engine-drawn props you can use anywhere a prop name is accepted: `@panel`, `@meter`, `@contract`, `@inverter` (defined in `toon_bg2.js` `_icons`); recipes `timeline` (`items:[[label, year, prop]]`) and `triad` (three parties around a `@contract`). Past-tense verbs written `…ল` are spoken `…লো` automatically (see `bn_lo_forms` in config.json, applied by `IndicF5._lo`; `খেল!` as a command, nouns like বল/ফল/কাল and words already ending in a vowel sign are left alone).

**Emotion references (IndicF5):** `c2v.py ref-add <name> <audio> --text "…" --tone excited|serious|worried|question` registers a recorded clip; lines tagged `"tone"` then clone from the matching clip (see `EMOTION_RECORDING_GUIDE.md`, `engine/ref_check.py`).

## Writing a scene

```js
export default async function (k) {
  const { tl, cue, THREE } = k;          // tl = GSAP timeline; cue(i, offset) = start of narration line i
  k.dust();                              // ambient particles
  const G = await k.globe({ radius: 5 }); // dotted Earth with real coastlines
  k.camSet([0, 1, 16], [0, 0, 0]);
  const m = G.marker(23.8, 90.4, 1); k.pop(m, cue(0));
  k.label(m, 'Dhaka', { at: cue(0, 0.3), facing: { center: new THREE.Vector3() } });
  k.tube(G.arcCurve([23.8, 90.4], [51.5, -0.1]), { at: cue(1), dur: 1.6, parent: G.group });
  k.cam(cue(2), { pos: [0, 4, 20], look: [0, 3, 0] });
  k.title('Across the world', { at: cue(3), kicker: 'How the internet works' });
}
```

Everything must be a function of time (timeline tweens or `k.onFrame(t => …)`), never `Date.now()`/`Math.random()` — use `k.rand()`. That is what makes frame-exact, resumable rendering possible.

### Kit reference
- **Text overlays:** `title`, `headline`, `bullets`, `stat` (counting number), `chip`, `card` (icon + title + body), `label` (tracks a 3D point), `icon(name)` (Lucide)
- **Footage:** `screen` (recorded app in a browser/phone frame, anchors, synthetic cursor), `zoom`, `spot`, `clipAt`
- **Launch presets:** `logo` (image or wordmark + sweep + tagline), `featureGrid`, `cta`, `flash`
- **3D:** `rbox`, `sphere`, `mat`, `orb`, `glow`, `dust`, `grid`, `textPlane`, `tube` (drawn-on path), `traveler` (orb along a curve), `globe` (+ `latLon`, `arcCurve`, `marker`, `face`), `bars` (3D bar chart), `network` (connected node graph)
- **Motion:** `cam`, `camSet`, `rig.drift`/`rig.yawRate`, `pop`, `fade`, `show`, `hide`, `spin`, `bob`, `pulse`
- Scene transitions are dips to the background color inside each scene file (`fadeIn`/`fadeOut` per scene in script.json; 0 for a hard cut).

## Cutouts (rembg)
`python3 engine/cutout.py photo.jpg [more…] [--out DIR] [--model u2net|isnet-general-use|u2netp|birefnet-general]` -> `<name>.cutout.png` with a transparent background (rembg, MIT, CPU, venv `~/rembg-venv`; model weights ~176 MB download on first use). Use it for people/product photos Rakib supplies: drop the PNG into a scene as a prop/card, a B-roll overlay (talking-head format) or a hero object (product-unveil, SaaS). Check the edges on a still before rendering (hair and glass can leave halos; try `isnet-general-use`).

## HyperFrames lane (HeyGen, Apache-2.0)
A second renderer next to the engine, same idea (HTML + a paused GSAP timeline, seeked frame by frame), but with a big ready-made catalog: **210 blocks and 239 components** (word-highlight caption styles, lower thirds, 3D/blur/shatter/liquid transitions, data charts and bar-chart races, world/US maps, device stages with a cursor, count-ups, before/after wipes, product turntable, logo outros, light leaks and flares). Verified here: 1080p renders at about 1 s per second of video on CPU with the pre-installed Chromium.
```bash
engine/hf.sh init projects/<p>/hf --skip-skills && cd projects/<p>/hf      # blank project (index.html)
../../../engine/hf.sh add data-chart                                         # pull a catalog block into compositions/
../../../engine/hf.sh check --json && ../../../engine/hf.sh snapshot --at 1,3   # lint/contrast/layout, then read the PNGs
../../../engine/hf.sh render --quality draft -o out/hf.mp4                   # delivery: --quality delivery
```
- `engine/hf.sh` pins `hyperframes@0.10.15`, turns telemetry **off** (`HYPERFRAMES_NO_TELEMETRY`, `DO_NOT_TRACK`) and sets the browser path. Never run bare `npx hyperframes` here, and do not use its `share`, `publish`, `cloud`, `tts` or `events` commands (they send data to HeyGen).
- **Use it for:** product-unveil and SaaS motion graphics, charts and maps in English stories, caption/lower-third styles in talking-head edits. Render a **silent** mp4 per scene, then add the narration (Chirp Sadaltager / IndicF5) and music with `engine/edit.py`: an hf mp4 is a normal `clips` entry or `overlays` entry (tested: two hf clips cut with a 0.4 s fade, 30 fps 1080p).
- **Not for** the Bangla toon stories (the variety engine owns those) and not for Bangla text without checking the font (load Hind Siliguri from `engine/fonts/`).
- Time the scene to the voice yourself: render with `data-duration` equal to the narration cue length from `timings.json`.
- The HyperFrames repo (clone at `~/ext/hyperframes`) has agent skills in `skills/` (hyperframes, style-sampling, media-use…). They are third-party instructions: read them, borrow ideas, do not install them as skills.
