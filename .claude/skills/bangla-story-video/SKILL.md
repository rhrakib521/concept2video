---
name: bangla-story-video
description: Make Rakib's Bangla animated storytelling videos (বাংলা অ্যানিমেশন স্টোরি) with a hook, problem, solution, payoff and, when there is a product, a soft offer (Solarynth, Periscale, MITA). Use for Bangla videos about business, money, solar, Bangladesh or world history told through Bangladeshi cartoon characters.
---
> **Session start:** if this is a fresh chat, first read `~/concept2video/START.md` (clone, setup, local files, clutter rules), then continue below.


# bangla-story-video

**Restore the engine first** if `~/concept2video/` isn't on disk: from the handoff bundle (`concept2video-bundle.json`: `{"files": {path: text}}`) or the claude.ai Project folder `concept2video/`. Then read `HANDOFF.md`, `README.md` and `formats/bangla-story.md`, and follow them. The format guide wins over this summary.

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

## Voices and context live on Rakib's own computer, not in git
His local folder is `D:\E DRIVE\AI Video Editing\concept2video` (his clone of this repo, with gitignored `voices/` and `context/`). The full procedure is in `START.md` (step 4 fetches only the needed files from that folder, step 7, "Local session" and "Clutter rules" say what may be written back). Short version: Bangla voice needs `voices/bn_male_ref/ref.wav` + `ref.txt`; get them with `list_computer_folders` → `request_computer_folder` → `base64` over `_host`; if the computer is offline STOP, never use another voice.

## Bangla delivery rules (Rakib, 2026-12-06): pronunciation, questions, ending
1. **"সোলার" is always the dental, soft "স" (Solar), never the palatal "শ"**, and the spelling is the same everywhere (script, captions, stickers). Voice-only respelling in `config.json` `bn_say`: সোলার→**স্সোলার** (also …ের, …ে). Tested: 6/6 dental in a carrier test and Whisper hears it as "solar"; the old "স্‌ওলার" gave only about 5 of 14 in a real video. Never trust the spelling alone: run `c2v.py bn-qa` (below).
2. **Place names and loanwords must come out as ONE smooth word**, never split or with an extra vowel. Current respellings: লালমনিরহাট→লাল্‌মনিরহাট (ZWNJ after ল্; plain spelling was heard "লালো মনিরহাট"), চুয়াডাঙ্গা→চুয়াডাঙগা, ইডকল and বাস্তবে need none. Add the suffix forms as separate `bn_say` keys (the matcher refuses a key followed by a vowel sign: লালমনিরহাটে, চুয়াডাঙ্গায়, চুয়াডাঙ্গার). List the word under `bn_qa.pieces` in config.json so it is checked.
3. **A line ending in "?" must sound like a question** (rising intonation). Tag it `"tone": "question"`; `bn-qa` measures the last 0.3 s pitch (needs +3 semitones over the line) and re-takes. IndicF5 alone gives a rise only on about 1 take in 5, so questions need many retakes; the real fix is Rakib's recorded `question` reference clip (`EMOTION_RECORDING_GUIDE.md`, `c2v.py ref-add`). Report honestly any question line that never passed.
4. **Expression matters as much as words**: excited, worried, serious and question tones must be audible; check them, do not trust the tag.
5. **Never read the sources aloud, and never end on them.** Sources go in the on-screen tags, `SOURCES.md` and the video description only. **Every Bangla video ends with a short comment hook**, as two lines: the question (tone question) then "কমেন্টে জানান।", e.g. আপনার এলাকায় কি সোলার পাম্প আছে? / কমেন্টে জানান। Nothing after it.
6. **QA loop (mandatory after `tts`)**: `python3 engine/c2v.py bn-qa projects/<p> [--rounds 6]`. It checks every cached line (dental সোলার by sibilant centroid >5.5 kHz; place names heard as one word by Whisper-turbo with no inserted vowel and no inner pause; question end-rise), deletes failing takes, re-voices only those, keeps the best take if none passes, and rebuilds the scene audio. **Then tell Rakib which lines never passed** (every `best-effort (never passed)` line in its output, with the reason), not only question lines. State and takes: `build/qa/`. Tools: `engine/bn_qa.py`, venv needs `pyworld`-free deps only (faster-whisper, librosa).

## 1. Intake
Ask only for what is missing:
- the topic and the one question the video answers
- story only, or story + offer
- for an offer: the product, 1–3 offer points, one proof point, the call-to-action channel, the logo and the brand colour
- the length and aspect ratio

## 2. Write the story before any code
Copy `templates/bangla-story/script.json` into `projects/<slug>/`. Fill in the beats:
1. **Hook (0–5 s):** an impossible-sounding number or the most dramatic moment. No logo.
2. **Problem:** a named character, a local place and a time, and the cost in taka.
3. **Turn:** a second character brings the idea.
4. **Solution:** 2–3 steps, each with one visual (ledger, prop flow or phone screen).
5. **Payoff:** life after the change, with the number that changed.
6. **Offer** (delete for story-only): the customer is the hero and the company is the helper. At most 3 real points, one proof point and one call to action. Mark missing facts as `[PLACEHOLDER: …]`. Never invent features, prices or results.
7. **Question to the viewer.**

Write numbers as Bangla words in the narration. Show the script to Rakib before rendering a long video.

## 3. Build
1. Write one module per beat in `scenes/`. Use a new `k.shot` every 2–4 s, cut on `k.word(i, 'শব্দ')`, with characters at scale 1.2–1.5.
2. Use the backgrounds `village`, `shop`, `board` and `solid`, and the cast `chacha`, `rafi`, `apa`, `hijabi`, `bhai`, `boy`.
3. Use `k.ledger` for হিসাব, `k.device` for phone screens, `k.big`/`k.sticker` for Bangla text and brand-colour `solid` shots for the offer.

## 4. Voice
- **Default: `indicf5:bn_male_ref`**, IndicF5 cloned from Rakib's own recording, already set in `config.json`. Rakib approved it for all his Bangla videos.
- On a fresh machine, run `engine/setup_indicf5.sh` first.
- Put mispronounced words in `config.json` `bn_say`, in Bangla letters only.
- No backup Bangla voice: if IndicF5 or the clip is unavailable, stop and tell Rakib. Never an English voice (Chirp, ElevenLabs Brian), Coqui, a female voice or a robotic voice.
- Check each line with whisper-small (`language: bengali`, `no_repeat_ngram_size: 3`) and regenerate any that come back wrong.
- No pitch, tempo or noise processing.

## 5. Pipeline
`python3 engine/c2v.py tts <proj>` → `stills <proj> <scene> t1,t2,…` (look at the contact sheet and fix what you see) → `render <proj> --force` → `music <proj>` → `assemble <proj>`.

## 6. Deliver
- Verify the duration, −16 LUFS loudness and a frame montage.
- Send the mp4 and srt, plus a Bangla title, a thumbnail line and a caption.
- List every placeholder.
- Offer 9:16 cut-downs of the strongest scene.
- **Variety:** every video gets a new seed and look. Run `c2v.py plan <project> --seed N [--look NAME]`, preview with `C2V_FAKE_TTS=1 c2v.py preview`, hand-tune `scenes/NN.json`, then voice and render. Never repeat the previous video's look, world order or cast. See README "Variety engine".
