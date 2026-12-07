---
name: talking-head-edit
description: "Edit Rakib's own talking-head or shoot footage (Bangla or English) in international agency style: cut pauses and fillers, punch-ins on jump cuts, correct word-by-word captions (Bangla shaped properly), a lower third, B-roll over the voice, gentle voice clean-up, grade, and 16:9 + face-centred 9:16 exports."
---
> **Session start:** if this is a fresh chat, first read `~/concept2video/START.md` (clone, setup, local files, clutter rules), then continue below.


# talking-head-edit

**Restore the engine first** if `~/concept2video/` isn't on disk: from the handoff bundle (`concept2video-bundle.json`; v2 has `files` and base64 `binary_files`, including `engine/fonts/*.ttf`) or the claude.ai Project folder `concept2video/`. Then:
- run `engine/setup_tools.sh`, and `engine/setup_indicf5.sh` for the ASR venv (faster-whisper)
- read `HANDOFF.md`, `README.md` and `formats/talking-head-edit.md`, and follow them. The format guide wins over this summary.

## Real data rule (Rakib, 2026-12-06): verify on the internet, never use dummy data
- **Before writing any number or assumption** (price, cost, tariff, subsidy, saving, ROI, percentage, date, law or rule, statistic, product fact), search the internet for the current real figure (WebSearch; check today's date; prefer official or primary sources, and two independent sources for prices). Do this at the script stage, before the storyboard, voice or render.
- **Never use dummy, placeholder or "ধরা যাক / উদাহরণ" numbers for sensitive information**: money, prices, savings, payback, subsidies, laws, health, safety, customer results, quotes, real people or companies. Labelling a made-up number as an example is NOT a way around this.
- **Record every figure with its source and date** in `script.json` `"sources"` and in the delivery message; put a short source line on screen where the format allows.
- **If a figure cannot be verified**: do not use it. Say it qualitatively, or ask Rakib for the real figure. `[PLACEHOLDER: …]` is for drafts only, never for a published video.
- **Assumptions are checked too** (a rule applies to a place, a farm size, a pump size, a year): state the checked basis, and re-check anything older than about a month.
- Fictional cartoon characters and names are fine (they are not data), but never present them as real people or real results.

## 1. Intake
Ask only for what is missing:
- the footage (put it in `uploads/`)
- the language (`bn` or `en`)
- his script, if he read one
- the name and title for the lower third (exactly as he writes them)
- keywords to highlight
- B-roll he wants (product screens, his clips) and the music (none, a mood, or a licensed file)
- exports: 16:9, 9:16, 1:1

## 2. Transcribe and correct
1. `python3 engine/talk.py transcribe <video> --lang bn|en`
2. **Bangla:** never use the draft text. Use his script, or correct the draft's spelling from context while keeping his words. Save it as `<video>.correct.txt`, then run `talk.py align <video> <correct.txt>`.
3. **English:** the draft is usually right. Still skim it for names and brand words (Periscale, MITA), fix them, and align.

## 3. Plan
1. `python3 engine/talk.py plan <video> --lang bn|en --project projects/<slug> --keywords "…" [--name "…" --title "…"] [--music <mood|file>]`
2. Show Rakib the printed caption text.
3. In `edit.json`:
   - move the strongest line to the front (cold open)
   - delete flubbed earlier takes
   - add `overlays` every 5–10 s (full or picture-in-picture), timed from `captions_words.json`

## 4. Render
1. `python3 engine/edit.py projects/<slug>/edit.json`
2. Check stills of the 16:9 and 9:16 outputs at several times:
   - captions correct and shaped (Bangla কার and যুক্তাক্ষর)
   - one caption at a time
   - face centred
   - B-roll on time
3. Check −16 LUFS.

## 5. Deliver
Send the mp4s and the srt, the list of cuts made, and any limits (static face crop).
