---
name: product-unveil-video
description: "Make Rakib's product unveiling / launch films in international agency style (Apple, Linear, Stripe-like): music-led, cut on the beat, big kinetic English type, product screens with push-ins, a logo reveal on the drop and a CTA. For new products, major releases or offers of MITA, Periscale, Solarynth and others."
---
> **Session start:** if this is a fresh chat, first read `~/concept2video/START.md` (clone, setup, local files, clutter rules), then continue below.


# product-unveil-video

**Restore the engine first** if `~/concept2video/` isn't on disk: from the handoff bundle (`concept2video-bundle.json`; v2 has `files` and base64 `binary_files`) or the claude.ai Project folder `concept2video/`. Then read `HANDOFF.md`, `README.md` and `formats/product-unveil.md`, and follow them. The format guide wins over this summary.

## Real data rule (Rakib, 2026-12-06): verify on the internet, never use dummy data
- **Before writing any number or assumption** (price, cost, tariff, subsidy, saving, ROI, percentage, date, law or rule, statistic, product fact), search the internet for the current real figure (WebSearch; check today's date; prefer official or primary sources, and two independent sources for prices). Do this at the script stage, before the storyboard, voice or render.
- **Never use dummy, placeholder or "ধরা যাক / উদাহরণ" numbers for sensitive information**: money, prices, savings, payback, subsidies, laws, health, safety, customer results, quotes, real people or companies. Labelling a made-up number as an example is NOT a way around this.
- **Record every figure with its source and date** in `script.json` `"sources"` and in the delivery message; put a short source line on screen where the format allows.
- **If a figure cannot be verified**: do not use it. Say it qualitatively, or ask Rakib for the real figure. `[PLACEHOLDER: …]` is for drafts only, never for a published video.
- **Assumptions are checked too** (a rule applies to a place, a farm size, a pump size, a year): state the checked basis, and re-check anything older than about a month.
- Fictional cartoon characters and names are fine (they are not data), but never present them as real people or real results.

## 1. Intake
Ask only for what is missing:
- the product and the one-line promise
- 3–5 features, from Rakib's material
- screens: screenshots or recordings, or permission to build marked mock-ups
- the CTA (button text, URL or launch date), the logo file and the brand colours
- the music: a licensed track file plus its licence, or a draft with the generated bed
- voice or no voice, and the length

## 2. Cut sheet
Copy `templates/product-unveil/` into `projects/<slug>/`. Write each scene's cues as silent cards with lengths in beats:
1. **Tease:** 4–6 cards × 2 beats, building to the drop.
2. **Reveal:** 8 beats.
3. **Features:** 4–8 beats each.
4. **Hero line.**
5. **CTA:** 8 beats.

Use 1–4 words per card with one `*accent*` word. Mark placeholders. Never invent features or dates.

## 3. Music
- Set `"music_file"` to the licensed track. Tempo and downbeat are detected automatically. Check the printed bpm, and set `"bpm"`/`"beat_offset"` if it's wrong.
- No track yet: `"music": "upbeat", "beat_sync": true` for a draft.

## 4. Build
- Use the template scenes: hard cuts with `k.tl.set(el, {opacity: 0}, cueEnd(i))`, and `k.flash` on the reveal and CTA (on `daylight`, use a tint, not white).
- Time pops and zooms with `k.beat(i)`.
- Measure screen targets with `engine/locate.py`.
- Use the `daylight` theme with the brand colours. No emoji, no characters, and `"captions": false`, `"sfx": false`.

## 5. Pipeline
`python3 engine/c2v.py tts <proj>` (prints the bpm; no voice is loaded for silent cards) → `stills <proj> <scene> <beat times>` → `render <proj> --force` → `music <proj>` → `assemble <proj>`.

## 6. Verify and deliver
- Check the duration, −16 LUFS and a frame montage.
- Check that the cuts land on beats: compare scene start times with `timings.json` `bpm`/`beat_offset`.
- Deliver a 16:9 master, 9:16 and 1:1 versions, a 6 s bumper and a poster frame.
- List the placeholders and the music licence.

## Polish and extra motion
- Run `formats/polish-checklist.md` on the stills before delivering.
- For charts, device stages, transitions and other catalog motion graphics, use the HyperFrames lane (`engine/hf.sh`, README "HyperFrames lane"): render a silent mp4, then add voice and music with `engine/edit.py`.
