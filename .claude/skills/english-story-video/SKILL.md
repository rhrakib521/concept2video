---
name: english-story-video
description: "Make Rakib's English animated storytelling videos for a professional, educated audience (founders, managers, investors): business strategy, economics, history, psychology and book ideas told as sourced case stories with a hook, tension, insight, proof, takeaway and an optional consultative offer for his products."
---
> **Session start:** if this is a fresh chat, first read `~/concept2video/START.md` (clone, setup, local files, clutter rules), then continue below.


# english-story-video

**Restore the engine first** if `~/concept2video/` isn't on disk: from the handoff bundle (`concept2video-bundle.json`; v2 has `files` and base64 `binary_files`) or the claude.ai Project folder `concept2video/`. Then read `HANDOFF.md`, `README.md` and `formats/english-story.md`, and follow them. The format guide wins over this summary.

## Voice routing: exact rules (a past mistake; never repeat)
**What goes where**
- **Bangla (`"lang": "bn"`) → IndicF5**, `config.json` `bn_voice` = `indicf5:bn_male_ref` (Rakib's own recording). Never ElevenLabs, Kokoro or any clone, unless Rakib asks for that in the same message.
- **English → Google Chirp 3 HD Sadaltager**, `config.json` `voice` = `chirp:Sadaltager` (free up to 1 million characters a month; Rakib switched from ElevenLabs Brian on 2026-12-08 because the credits ran out). ElevenLabs Brian (`eleven:nPczCjzI2devNBz1zQrb`) only when Rakib names it for that video. The English clones (ZipVoice, Chatterbox, CosyVoice2) were rejected: do not offer or use them.
- `voice` is the English house voice and `bn_voice` is the Bangla one. Do not put `"voice"` in a Bangla `script.json`.

**How the engine decides** (`c2v.load()` + `voices.backend()`): `load()` copies the global `voice` into scripts but skips it for `lang: bn`; `backend()` sends Bangla to `bn_voice` unless the script itself sets `"voice": "eleven:…"`.

**The mistake (2026-12-06).** I switched the English default to Brian by editing `config.json`. The engine copied it into the Bangla story, so all 28 Bangla lines went to ElevenLabs (credits spent) instead of IndicF5. A run that finished in 45 s should have warned me, because real IndicF5 takes minutes per video.

**Checks, every time**
1. Before any `tts`: `python3 engine/c2v.py voice-route projects/<p>` must print `IndicF5` for Bangla and `Chirp` for English (plus `Chirp reachable`). If it prints `STOP`, fix the routing or the Chirp sign-in first; never fall back to another English voice.
2. When `tts` starts, the first log line must be `voice: indicf5 bn_male_ref` (Bangla) or `voice: eleven …` (English). If a Bangla run says `eleven`, kill it at once (`pkill -f c2v.py`).
3. A `tts` that finishes in seconds, or reports the same durations as an earlier voice, means a cache hit or the wrong backend. For Bangla, `indicf5_worker.py` must be running while it generates.
4. After editing `config.json`, `c2v.py` or `voices.py`: re-run `voice-route` on one Bangla and one English project before generating anything.
5. Before changing any shared default, list everything that reads it (grep for the key) and test both languages.

## Real data rule (Rakib, 2026-12-06): verify on the internet, never use dummy data
- **Before writing any number or assumption** (price, cost, tariff, subsidy, saving, ROI, percentage, date, law or rule, statistic, product fact), search the internet for the current real figure (WebSearch; check today's date; prefer official or primary sources, and two independent sources for prices). Do this at the script stage, before the storyboard, voice or render.
- **Never use dummy, placeholder or "ধরা যাক / উদাহরণ" numbers for sensitive information**: money, prices, savings, payback, subsidies, laws, health, safety, customer results, quotes, real people or companies. Labelling a made-up number as an example is NOT a way around this.
- **Record every figure with its source and date** in `script.json` `"sources"` and in the delivery message; put a short source line on screen where the format allows.
- **If a figure cannot be verified**: do not use it. Say it qualitatively, or ask Rakib for the real figure. `[PLACEHOLDER: …]` is for drafts only, never for a published video.
- **Assumptions are checked too** (a rule applies to a place, a farm size, a pump size, a year): state the checked basis, and re-check anything older than about a month.
- Fictional cartoon characters and names are fine (they are not data), but never present them as real people or real results.

## 1. Intake
Ask only for what is missing:
- the topic and the one question the video answers
- story only, or story + offer
- for an offer: the product, one proof point, the call to action and the brand colour
- the length and platform (YouTube 16:9, LinkedIn 1:1 or 4:5)

## 2. Research
- Find the facts first, from primary or reputable sources. Keep a source list in script.json `sources`.
- Never invent a number. Cut any claim you can't source.
- Mark composite characters as composites. Describe real people only as documented.

## 3. Write the script before any code
Copy `templates/english-story/script.json` into `projects/<slug>/`. Fill in the beats:
1. **Hook:** a counter-intuitive fact with stakes.
2. **Context:** who, where, when, and why it matters.
3. **Tension:** the assumption, the bet, the cost.
4. **Insight:** a 2–3 step mechanism.
5. **Proof:** sourced numbers.
6. **Takeaway:** one repeatable line.
7. **Offer** (delete if none): consultative, real facts only, `[PLACEHOLDER: …]` for missing ones.
8. **Question.**

Narrate in your own words, at 150–170 wpm. Show Rakib the script before rendering anything over 2 minutes.

## 4. Build
- Write one module per beat. Use a new `k.shot` every 3–5 s and hold numbers for at least 2 s.
- Restrained animation: at most one emoji prop per shot, confetti only at the payoff, subtle moods. Keep the look bright.
- Use `"style": "3d"` on a scene for charts, globes and maps (`k.bars`, `k.stat`, `k.globe`). Put a source sticker on every number.

## 5. Voice
- Google Chirp 3 HD Sadaltager (`chirp:Sadaltager`, Rakib's pick, 2026-12-08: "composed") at `chirp_speed` 1.0 (normal speed; he tried 1.1 and went back to 1.0). Second choice: Rasalgethi (`chirp:Rasalgethi`). Per-line `"tone"`: question, excited, serious or worried (config `chirp_tones` sets speed and ending; Chirp has no emotion control). ElevenLabs Brian only when Rakib names it. Offline fallback: Kokoro `am_michael` at 1.2.
- Whisper base.en on every line. Fix names with `say` or `brands`, and spell out acronyms in `say`.

## 6. Pipeline
`python3 engine/c2v.py tts <proj>` → `stills <proj> <scene> t1,t2,…` (fix what you see) → `render <proj> --force` → `music <proj>` → `assemble <proj>`.

## 7. Deliver
- Verify the duration, −16 LUFS loudness and a frame montage.
- Send the mp4 and srt, plus a title, a description with sources and chapters, and a LinkedIn post text.
- List every placeholder and every source.
