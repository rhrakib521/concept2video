---
name: saas-explainer-video
description: Make Rakib's polished English SaaS explainer videos (Periscale, MITA and other products) in a premium, bright, animation-heavy style with real product screenshots, push-ins, spotlights and English keyword typography. Also covers product demos from screen recordings.
---
> **Session start:** if this is a fresh chat, first read `~/concept2video/START.md` (clone, setup, local files, clutter rules), then continue below.


# saas-explainer-video

**Restore the engine first** if `~/concept2video/` isn't on disk: from the handoff bundle (`concept2video-bundle.json`; v2 has `files` and base64 `binary_files`) or the claude.ai Project folder `concept2video/`. Then read `HANDOFF.md`, `README.md` and `formats/saas-explainer.md`, and follow them. The format guide wins over this summary.

## Real data rule (Rakib, 2026-12-06): verify on the internet, never use dummy data
- **Before writing any number or assumption** (price, cost, tariff, subsidy, saving, ROI, percentage, date, law or rule, statistic, product fact), search the internet for the current real figure (WebSearch; check today's date; prefer official or primary sources, and two independent sources for prices). Do this at the script stage, before the storyboard, voice or render.
- **Never use dummy, placeholder or "ধরা যাক / উদাহরণ" numbers for sensitive information**: money, prices, savings, payback, subsidies, laws, health, safety, customer results, quotes, real people or companies. Labelling a made-up number as an example is NOT a way around this.
- **Record every figure with its source and date** in `script.json` `"sources"` and in the delivery message; put a short source line on screen where the format allows.
- **If a figure cannot be verified**: do not use it. Say it qualitatively, or ask Rakib for the real figure. `[PLACEHOLDER: …]` is for drafts only, never for a published video.
- **Assumptions are checked too** (a rule applies to a place, a farm size, a pump size, a year): state the checked basis, and re-check anything older than about a month.
- Fictional cartoon characters and names are fine (they are not data), but never present them as real people or real results.

## 1. Intake
Ask only for what is missing:
- the product and the audience
- 3–5 features, from Rakib's own material
- screenshots or recordings (1440×900 or 2×, demo data only), or permission to build marked mock-ups
- proof (real numbers or quotes), the CTA and URL, the logo file and the brand colour
- the length

## 2. Script
Copy `templates/saas-explainer/script.json` into `projects/<slug>/`. Fill in the beats:
1. **Pain:** a toon scene.
2. **Promise.**
3. **Features:** 3–5 of them, one per scene.
4. **Proof:** real only, or delete the scene.
5. **CTA.**

Never invent features, numbers, logos or testimonials. Mark placeholders.

## 3. Screens
- Put the screenshots in `projects/<slug>/assets/`.
- Measure every zoom and spotlight target with `python3 engine/locate.py <mock.html|url> "<selector>" --shot assets/<name>.png`, or measure from a still. Never guess coordinates.

## 4. Build
- Copy `templates/saas-explainer/scenes/feature.js` once per feature and fill in `FEATURE`: a headline with an `*accent*` keyword, the shot, focus, spotlight and chips.
- Use the `daylight` theme with the brand colour as the only accent.
- Something moves every 1–2 s, and the picture changes every 3–5 s.
- Keep the screen ≤ 0.64 of the frame width.
- The promise uses `k.logo`. The CTA uses `k.cta`.

## 5. Voice
- Google Chirp 3 HD Sadaltager (`chirp:Sadaltager`, the house English voice). ElevenLabs Brian only when Rakib names it. Fallback: Kokoro `am_michael` at 1.2.
- Whisper base.en on every line. Put brand pronunciations in `config.json` `brands`.

## 6. Pipeline
`python3 engine/c2v.py tts <proj>` → `stills <proj> <scene> <spotlight times>` (check every spotlight lands on its target) → `render <proj> --force` → `music <proj>` → `assemble <proj>`.

## 7. Deliver
- Verify the duration, −16 LUFS loudness and a frame montage.
- Send the mp4 and srt, a 30 s cut-down, and 1:1 / 9:16 versions if wanted.
- List every placeholder and every screen source.

## Polish and extra motion
- Run `formats/polish-checklist.md` on the stills before delivering.
- For charts, device stages, transitions and other catalog motion graphics, use the HyperFrames lane (`engine/hf.sh`, README "HyperFrames lane"): render a silent mp4, then add voice and music with `engine/edit.py`.
