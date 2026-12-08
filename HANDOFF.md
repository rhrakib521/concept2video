# concept2video: handoff (what works, what Rakib likes)

A new session should restore this bundle, read this file, `README.md` and `formats/*.md`, then continue the work.

## Rakib's standing preferences (confirmed)
- **Look:** bright, cartoonish, animated, with real-life scenarios. A new shot every 2–5 s, a hook in the first 5 s, characters large on screen. Never dark, low-mood or static.
- **Voice:**
  - It must sound natural and human, clear, smooth, never robotic, never slow.
  - No distortion, noise or broken words.
  - A good pre-trained voice is fine; it doesn't need to be his clone.
  - Bangla: a clear male voice. Correct, natural pronunciation is the top priority. Never female.
- **Five formats, each with its own skill, guide and template** (`formats/`, `skills/`, `templates/`):
  1. **Bangla storytelling** (hook → problem → solution → payoff → optional offer → question): `formats/bangla-story.md`, skill `bangla-story-video`.
  2. **English storytelling for a professional audience** (sourced, calm authority, consultative offer): `formats/english-story.md`, skill `english-story-video`.
  3. **Polished SaaS explainer** (daylight theme, real screenshots, push-ins, spotlights, English keyword type): `formats/saas-explainer.md`, skill `saas-explainer-video`.
  4. **Product unveiling, agency style** (music-led, cut on the beat, kinetic type, reveal on the drop): `formats/product-unveil.md`, skill `product-unveil-video`.
  5. **Talking-head edit, Bangla and English** (pause/filler cuts, punch-ins, word-highlight captions, B-roll, 9:16): `formats/talking-head-edit.md`, skill `talking-head-edit`.
- **Topics he wants:** solar (Solarynth Energy), Periscale, new businesses, Bangladesh history, world history.

## What worked (keep doing)
- **Toon engine** (`engine/toon.js`, `"style": "toon"`), rendering at about 7 fps on CPU:
  - flat illustrated backgrounds; characters with moods and gestures; Fluent Emoji props
  - `k.big` and `k.sticker` text; `k.ledger` cards; `k.device` UI mock-ups
  - sound effects, and captions that highlight word by word
- **The story playbook**, learned from the FinPro Bangla page, whose story reel got 288K views while its list videos got about 300:
  - a hook that sounds impossible
  - named characters with a conflict
  - local places
  - numbers on a chalkboard
  - an emotional beat
  - a question to the viewer at the end
- **Bangla assets:**
  - **Backgrounds:** `village`, `shop` (dark/solar/night), `board`.
  - **Cast:** `chacha`, `rafi`, `apa`, `hijabi`, `bhai`, `boy`.
  - **Text:** Hind Siliguri font, with `"lang": "bn"` for line heights.
- **English narrator:** Kokoro `am_michael` at `voice_speed` 1.2 is clean. Check every line with Whisper base.en and fix misheard words with `say`/`brands` (Periscale → "Perry-scale"). Spell acronyms in `say` ("A I") and keep the captions clean.
- **Pace:** about 190 wpm overall, with short pauses (`sentence_gap` 0.12–0.3).
- **Bangla voice target** (measured from a narrator Rakib liked):
  - a lively male voice, about 160 Hz, with wide intonation
  - breath pauses of about 0.45–0.5 s between phrases, about 21 a minute
  - warm low-mids, a soft 2–5 kHz, a little air on top
- **Delivery:** always check stills, then verify the duration, −16 LUFS loudness and a frame montage. Deliver the mp4 and srt.

## English voice: Google Chirp 3 HD (2026-12-08)
- **Why:** ElevenLabs' 10,000 credits lasted about 3 videos. Chirp 3 HD is free for the first 1 million characters a month (a 3-minute narration is about 3,000 characters), then US$30 per million (Google pricing page, checked 2026-12-08).
- **Setting:** `config.json` `voice` = `chirp:Sadaltager`, `chirp_lang` en-US, `chirp_speed` 1.0, `chirp_tones` (excited ×1.06 and "!", question "?", serious ×0.95, worried ×0.93). Rakib heard 8 male samples of the Periscale lines (Charon, Orus, Algenib, Iapetus, Alnilam, Sadaltager, Fenrir, Rasalgethi; 171–198 wpm in-line at speed 1.0, about 3 s per 3 lines), first took Charon, then compared Charon vs Rasalgethi and Rasalgethi vs Sadaltager side by side (7 lines incl. question, excited, serious and MITA). **Final: Sadaltager ("composed") at normal speed 1.0 (he tried 1.1× and went back to 1.0); Rasalgethi is the second choice** (`chirp:Rasalgethi`).
- **Engine:** `voices.Chirp` posts to `https://texttospeech.googleapis.com/v1/text:synthesize` (LINEAR16, 24 kHz) with plain urllib; no Google package is needed. Chirp has no emotion control (only speed, pauses and pronunciation), so tone comes from the voice choice plus `chirp_tones`.
- **Sign-in, first match wins:** `GOOGLE_TTS_API_KEY` (environment or `.env`) → `GOOGLE_APPLICATION_CREDENTIALS` service-account JSON (his PC: `C:\Users\admin\tts-key.json`, project `robust-flow-517106-a1`; RS256 is signed in plain Python, nothing installed) → nothing, so in a cloud session the network secret on `texttospeech.googleapis.com` adds `X-Goog-Api-Key`.
- **Guard:** `c2v.py voice-route <p>` lists voices (free) and prints `STOP` if Chirp is not signed in. Bangla routing is unchanged (IndicF5).
- **Emotion test (2026-12-08): Rakib keeps the normal tones.** On a 65 s story with emotional ups and downs he first found the excited lines too flat and the "home for dinner" ending not gripping. He heard two stronger versions (excited +2 st/+2 dB/1.10× and +4 st/+3 dB/1.14×; a build-up ending "But the best part? … It wasn't the money. … It was dinner." in a slower, lower `warm` tone) and chose to keep the normal tones. Optional tools stay in the engine, unused by default: a tone may also set `"pitch"` (e.g. `"+2st"`) and `"volume"` (`"+2dB"`), sent as SSML; a line's `say` may hold `[pause short]`, `[pause]` or `[pause long]`; a script's own `"chirp_tones"` override the house ones tone by tone. Use them only when Rakib asks for more drama.
- **Windows:** `c2v.py` reruns itself with `-X utf8`, because `config.json` holds Bangla and Python on Windows read it as cp1252.

## Bangla voice (DONE: Rakib: "this voice for bangla is perfect, make it default for all my uses")
- **Default Bangla narrator = IndicF5 cloned from Rakib's own recording.** `config.json`: `bn_voice` = `indicf5:bn_male_ref`, `indicf5_speed` 1.2, `indicf5_nfe` 32, `indicf5_cfg` 2.0, `indicf5_python` = `~/indicf5-venv/bin/python`. Free, offline-capable, MIT model, his own voice reference, so commercial use is fine.
- **Fresh machine:** run `engine/setup_indicf5.sh` (torch from PyPI, IndicF5 from GitHub, pins numpy 2.1-2.3 etc.). The reference is in `voices/bn_male_ref/` (`ref.wav` + `ref.txt`, exact words). Load the model the working way only: `engine/indicf5_worker.py` (never `AutoModel.from_pretrained`, which fails with a meta-device error).
- **Speed:** about 1 min per line on 4 CPU cores, 25 min for a 21-line video, plus ~2 min model load. Do not run another heavy job at the same time (a parallel job slowed generation about 5x). The engine runs the worker persistently (`--serve`), so the model loads once per run.
- **Pronunciation fixes** live in `config.json` `bn_say` (voice-only respellings, whole-word, single regex pass; captions keep the real spelling): `বসল`→`বসলো`; `সোলার`→`স্সোলার` (current since 2026-12-06, see "Bangla QA tool and final respellings"; plain সোলার sounds like "Sholar"). Bangla letters only, never Hindi/Devanagari. Add more words there when Rakib hears one wrong. Loanwords not yet checked: প্যানেল, ব্যাটারি, লোডশেডিং.
- **Checking:** Whisper-small (`language=bengali`, `no_repeat_ngram_size=3`, via transformers) writes Devanagari but proves the words are there; a human listen is still needed for naturalness.
- **No backup for Bangla (Rakib, 2026-12-07: never swap the voices).** ElevenLabs Brian is the English narrator only. ElevenLabs (`eleven:nPczCjzI2devNBz1zQrb`, George `JBFqnCBsd6RMkjVDRZzb`) goes via the network secret on `api.elevenlabs.io` (header `xi-api-key`; the key is restricted: no `user_read`). Azure `azure:bn-BD-PradeepNeural` is untested. Per-script override: `"bn_voice"` in script.json. Brian cannot be extracted or cloned from ElevenLabs output (their terms). Coqui was tried and rejected ("very bad"), and removed.
- **Untried:** ai4bharat/indic-parler-tts (Apache-2.0, preset Bangla male speakers, gated on HF).

## Avoid (lessons)
- Don't post-process voices heavily: pitch shifting, time stretching, RNNoise or gates gave "electrical" artefacts.
- Don't use non-commercial models (`ehzawad/indicf5-bangla-tts` is research-only; `facebook/mms-tts-ben` is CC-BY-NC) for his business videos.
- Don't invent product features. Mark placeholders as placeholders.


## Voice decision (2026-11-28)
- Rakib listened to ElevenLabs v4 (Brian, Eric, George) on the 7 solar lines in Bangla and English: **Brian is clearly best** (voice id nPczCjzI2devNBz1zQrb), George second (JBFqnCBsd6RMkjVDRZzb), Eric not chosen.
- `config.json`: `bn_voice` = `eleven:nPczCjzI2devNBz1zQrb` (no offline fallback is configured yet; ElevenLabs being unreachable stops the run with an error). George stays the alternate.
- ElevenLabs key: network secret on api.elevenlabs.io with header `xi-api-key` (the old `Authorization` header gives 401). The key is restricted: it lacks `user_read`, so `el_check()` tests `/v1/models`.
- IndicF5 not rebuilt yet; only worth doing if ElevenLabs credits or pricing become a problem.

## Coqui removed (2026-11-29)
Rakib judged Coqui male "very bad, not enough" and asked to delete everything related to it. Removed: the venv, the model, samples, the `CoquiBangla` class and `coqui:` backend in `voices.py`, and `bn_voice_offline` in `config.json`. Do not reinstall it. The next free-voice work is IndicF5 with a reference clip Rakib owns (Brian cannot be extracted or cloned from ElevenLabs output: their terms).

## IndicF5 set up (2026-11-29)
- Venv `~/indicf5-venv` (torch from PyPI, IndicF5 from GitHub, numpy 2.3, transformers 4.57, huggingface_hub<1, datasets<4). `engine/indicf5_worker.py` builds INF5Model from the config + safetensors (never AutoModel.from_pretrained). `IndicF5` class in `voices.py`, selected by `bn_voice: "indicf5:<ref>"` (default ref `bn_male_ref`), runs the worker with `--serve`. Config keys `indicf5_python`, `indicf5_speed`.
- Reference: `voices/bn_male_ref/ref.wav` + `ref.txt` = a clip Rakib recorded himself reading the reference sentence (11.2 s, trimmed to 11.16 s, 24 kHz mono). Not Coqui or ElevenLabs audio. `bn_voice` is still Brian (ElevenLabs) until Rakib prefers IndicF5.
- First test: 7 solar lines took ~7 min on 4 CPU cores (about 1 min per line after a short model load), 38.0 s of audio vs Brian's 34 s. Whisper-small (Bangla) read lines 1, 2, 4, 6 well; lines 3, 5, 7 came back garbled, so listen to those. Rakib's verdict: pending.

## IndicF5 tuned and full video made (2026-11-29)
- Rakib chose IndicF5 quality A (nfe 32, cfg 2.0) at speed 1.2 (permanent: `indicf5_speed` 1.2, `indicf5_nfe` 32, `indicf5_cfg` 2.0). IndicF5's own speed control is used, never time-stretching.
- `bn_say` in config.json = voice-only respellings applied by `IndicF5._prep` in one regex pass (whole words only; captions keep the real spelling): `বসল`→`বসলো`; `সোলার`→`স্‌ওলার` (superseded 2026-12-06 by `স্সোলার`; bare s + separate ও; Rakib confirmed it gives an s, plain সোলার sounded like "Sholar"; Devanagari/Hindi is NOT allowed, Bangla letters only); the phrase `চালে বসল সোলার প্যানেল আর ব্যাটারি` → with commas (the comma version sounded better).
- Full video with this voice: `projects/bn-solar-savings-indicf5/` (script.json carries `"bn_voice": "indicf5:bn_male_ref"`; global default is still Brian/ElevenLabs). 102.4 s, 1080p, -16.1 LUFS. Voice generation ~25 min on 4 CPU cores.
- Untried alternative: ai4bharat/indic-parler-tts (Apache-2.0, preset Bangla male speakers, no reference clip, auto-gated on HF). Slow on CPU.


## Session 3 (2026-11-30): five formats, engine upgrades
Everything here was tested with real renders (stills checked, loudness measured).
- **Per-scene style:** a scene can set `"style": "toon"` or `"3d"` to override the video's style (toon story bits inside a 3D/SaaS video, 3D charts inside a toon story).
- **`daylight` theme** (bright, premium) for the 3D kit, with light cards, chips, captions and device chrome. All the other kit themes are dark.
- **Screenshots in `k.screen`:** png/jpg/webp/svg as well as video; zoom, spot and cursor work the same. `engine/locate.py` measures element positions in a mock or URL as fractions for zooms and spotlights (never guess them).
- **Kit text:** `*accent*` and `|` work in `title`/`headline`/`logo`/`cta`/etc., as in toon's `k.big`. The spotlight label is fixed (it was squashed), and the stray cursor is hidden when there's no cursor path.
- **Music mode:**
  - `"music_file"` gives automatic tempo and downbeat detection (`c2v.detect_beats`, verified: tempo within 0.03 bpm, phase within 11–18 ms).
  - `"beat_sync": true` does the same with the generated beds (108/116/96 bpm).
  - Scenes end exactly on beats.
  - Silent text-only cues: `{"text", "silent": true, "beats": n}`.
  - `k.beat(i)` and `k.beats` in both kits.
- **Talking-head editing:** `engine/talk.py`, `engine/asr_worker.py` (faster-whisper large-v3-turbo int8, 2.2 GB RAM) and `engine/captions.py` (ASS word-highlight captions).
  - `edit.py` gained per-clip `punch`, `voice_polish`, per-aspect captions, `reframe` (face-centred 9:16 / 1:1) and `overlays` (B-roll over the voice).
  - **Bangla captions must burn with `ass` + `shaping=complex`.** The old `subtitles` filter rendered Bangla wrongly; it's now fixed everywhere in edit.py.
- **Caption fonts:** `engine/fonts/*.ttf` (Hind Siliguri, Inter), converted from @fontsource.
- **Setup on a fresh machine:** `engine/setup_tools.sh` (Playwright, fonts, OpenCV < 5, npm vendor) and `engine/setup_indicf5.sh` (torch venv: IndicF5 voice and faster-whisper). Cloud Chromium: `CHROME_PATH=/opt/pw-browsers/chromium`.
- **Voice decisions stand:**
  - Bangla: IndicF5 cloned from Rakib's recording.
  - English: Google Chirp 3 HD Sadaltager at 1.0× (`chirp:Sadaltager`; second choice Rasalgethi) since 2026-12-08 (see "English voice: Google Chirp 3 HD"). ElevenLabs Brian only when Rakib names it. Offline fallback: Kokoro `am_michael`.
- **Pending from Rakib:**
  - real talking-head footage, to run format 5 on a real face
  - a licensed music track for format 4
  - real offer facts for format 1
  - a real product screenshot set for format 3
- **Optional:** approve ai4bharat IndicConformer (MIT, gated) on Hugging Face for better Bangla transcript text.

## Second story made with the IndicF5 default voice (2026-11-29)
- `projects/bn-solar-integration/`: "করিম ভাইয়ের ডিজেল পাম্প আর সোলার সিস্টেম" (irrigation pump, 23 lines / 236 words, 93.0 s, -16.1 LUFS). Chain shown in order: panel → inverter → pump, battery for cloudy days, phone app (labelled নমুনা), net metering (labelled নিয়ম আলাদা হতে পারে). Illustrative numbers only (system ২,০০,০০০ টাকা, diesel ৮,০০০ টাকা/মাস → ~25 months), all marked উদাহরণ.
- Voice generation took ~25 min (CPU, nothing else running); video render ~5 min.
- Lessons: the `hijabi` cast sprite renders with a bare head: use `apa` for a woman/girl. The shop background always shows a grocery sign (`রহিম স্টোর`), so don't use it for a farm; draw custom things with `k.card(<svg>)`. `bn_say` also needs inflected forms (`সোলারের`, `সোলারে` are added). Big text needs `|` line breaks or words run together. Keep the final question shot at least ~2.5 s.
- Not yet checked by ear: loanwords ইনভার্টার, অ্যাপ, নেট মিটারিং, গ্রিড, প্যানেল, ব্যাটারি.

## Variety engine (2026-11-30)
Rakib asked: "make it different time to time, don't stick to the same design; use many backgrounds, cartoon styles and other things; build the best possible generation engine". Built: 7 looks (`looks.json` + CSS), 7 new backgrounds (`engine/toon_bg2.js`), a storyboard interpreter with 10 recipes (`engine/recipes.js`), a seeded director (`engine/director.py`, `c2v.py plan`), and a silent animatic (`c2v.py preview`, `C2V_FAKE_TTS=1`). Full docs: README "Variety engine".
- Workflow per new video: write the narration, `plan` with a NEW seed and look, `preview`, view stills, hand-edit `scenes/NN.json` (or write shots by hand), then voice with IndicF5 and render. Never reuse the previous video's look or world order.
- Lessons: keep one protagonist per story (the director uses `who:["main"]`); the `hijabi` sprite renders bald, use `apa`/`girl`; the `shop` background always shows a grocery sign; big text needs `|` line breaks; put loanword respellings in `bn_say`.
- `projects/bn-solar-savings`, `bn-solar-savings-indicf5`, `bn-solar-integration` are finished videos (hand-written scenes). `projects/demo-v1..3` are the same story planned with seeds 1-3 (comic / sunny / retro looks), `projects/bg-test` shows the 7 new backgrounds.

## "লো" pronunciation rule and the OPEX solar story (2026-11-30)
- Rakib: words that should end in a long "লো" sound (হলো, বসলো, খেলো, দিলো, এলো, গেলো) were read as short "বসল"; but বল, খেল (command), দোল must stay short. Fix: `config.json` `bn_lo_forms` (≈74 past-tense forms) + `IndicF5._lo`: converts the listed forms to …লো, mid-sentence for `খেল`, never touches nouns or words that already end in ো/া/ি. Also write new scripts with the explicit spelling (…লো) so captions match what is spoken. Extend `bn_lo_forms` when a new verb is heard wrong.
- Research for the story (Nov 2026, from web search, primary texts not opened: the news sites are not on this environment's network allow-list): the **Special Solar Power Installation Ordinance, 2026** (signed 19 Oct 2026) allows systems up to 5 MW on rooftops/premises/vacant land/water bodies of public and private buildings; **OPEX** (provider pays installation and maintenance) is the primary model, CAPEX for eligible organisations; a three-party agreement (consumer, service provider, competent authority) covers site-use rights, equipment standards, e-waste, tariffs and net metering; theft of components up to 3 years, damage up to 5 years or Tk 5,00,000. A Power Division notification dated 1 Nov 2026 (single source, AsiaDaily) sets standard CAPEX/OPEX documents: provider owns and carries costs for 15 years from COD (extendable), at least 10% free electricity for the roof owner, free transfer at the end, performance security 3%. Net metering guideline 2025: surplus tariff Tk 10.50/kWh for eligible systems installed by 28 Feb 2027, for 3 years. NOT confirmed: that the OPEX price must be below the grid price (the agreement sets it) and that private homes get the same terms as public buildings. The story therefore says "if the contract price is lower than the grid price" and marks all numbers as an example.
- `projects/solar-opex/`: "জাহিদ সাহেবের ছাদ" (OPEX explainer), hand-tuned storyboards, look `paper`, seed 17, IndicF5 voice. New visuals: apartment + aerial backgrounds, @panel/@meter/@contract/@inverter props, timeline and triad recipes.
- solar-opex video delivered 2026-11-30: 129.2 s, 1080p, -16.1 LUFS, 7 scenes, look `paper`, seed 17, 30 narration lines (313 words). Lesson: the director's auto "second half" shot looked empty for triad/timeline/compare beats, so recipes.js now only splits a long line in two when the beat has `second` or (scene/quote/crowd with props). Voice generation: ~45 min for 25 lines with the CPU contended by renders, so do not run stills while the voice runs. Always check a montage of the final video before delivering.
- Rakib (2026-11-30): video length follows the topic: a big topic can run 2, 3 or 5 minutes, do not trim for time.
- Tone per line (2026-11-30, Rakib asked for line-end emotion): narration lines may be `{"text": "...", "tone": "excited|question|serious|worried"}` (calm = plain string). `c2v.py tts` prefixes `[tone]` for voices with `supports_tone` (IndicF5); `IndicF5._tone` applies `config.json indicf5_tones` (speed multiplier and ending mark: excited = faster + `!`, question = `?`, serious/worried = slower). Untagged lines keep their old cache. With one reference clip the effect is subtle; stronger emotion needs separate reference clips per emotion (Rakib can record excited/calm/serious versions of the reference sentence).
- OPEX (ওপেক্স) must sound like "ও-পেক্স" (O-peks): see `bn_say` for the chosen respelling.
- Cache keys (2026-11-30): `IndicF5.key` no longer includes `bn_say`; `c2v.py tts` keys each line on `vb.cache_text(spoken)` (tone, speed and respellings applied), so a pronunciation change re-voices only the lines it touches.
- solar-opex v2 (2026-11-30): 8 scenes, 35 lines, 145 s, new scene `07_check` (4 things to check before signing), 18 lines with tones, OPEX spoken as ও-পেক্স (`bn_say`: ওপেক্স→ও-পেক্স, Rakib picked take D of four), look `paper`.

## Emotion reference clips (2026-12-01)
Rakib chose to record emotion clips. `EMOTION_RECORDING_GUIDE.md` has the exact sentences for excited / serious / worried / question (6-10 s each, same room and phone distance as the original reference). Engine support is built and tested (the worker switched reference per request):
- `c2v.py ref-add <name> <audio> --text "exact words" --tone excited` -> `voices/<name>/ref.wav` (mono 24 kHz, silence trimmed, auto-scaled if clipped) + `ref.txt`, and sets `config.json indicf5_refs[tone]`. `c2v.py ref-list` shows them. Check a clip first with `~/indicf5-venv/bin/python engine/ref_check.py <wav> "<words>"` (duration, peak, noise floor, what Whisper hears).
- A line with `"tone": "excited"` is cloned from the `excited` clip when one is registered (its tempo is in the clip, so the tone speed multiplier is skipped; the ending mark `!`/`?` still applies); otherwise it falls back to the calm reference + punctuation + speed. The cache key includes the clip id (`ref=<name>:<hash>`), so only toned lines re-voice when a clip is added or replaced; calm lines keep their takes.
- Waiting on Rakib's four recordings. Next: ref_check each, `ref-add`, re-voice the 18 toned lines of `projects/solar-opex` (~30 min, nothing else heavy running), render, deliver v3, update the artifact (voices/*/ref.wav go in `binary_files`).

## English clone experiments (2026-12-01..05): rejected, English stays ElevenLabs Brian
Rakib asked for a local English voice cloned from his own recording (`Periscale_for_Restaurant_-_2mins_Voice.m4a`). Tried, all judged not good enough or not finished:
- ZipVoice (`clone:rakib_en`, voices/rakib_en): rejected ("terrible"): noise, accent, rhythm, not his voice. Needed models/ downloads (int8 + whisper-tiny.en) the bundle lacks.
- Chatterbox (MIT, `~/cb-venv`, voices/rakib_en_cb): words correct, but rejected ("rubbish"). Its pace can't be raised natively; stretching blurs words. Needs `setuptools<81` so the Perth watermark loads (watermark kept on).
- IndicF5 on English text: gibberish. It only speaks Indian languages.
- CosyVoice2-0.5B (Apache-2.0, `~/cosy`, weights 4.1 GB, venv 7 GB, needs pyarrow<18 + pyworld + `speed` arg, reference as a file path): Rakib: "the tone voice sounds good", but 1.4x was too fast and pronunciation of foreign words (gnocchi, quinoa, Chattogram) was still wrong. ~50 s per sentence on CPU. Respelling in syllables (hyphens) made most words worse; only "meez on plahss" helped. Not wired into the engine. Best settings so far: speed 1.2, plain spelling.
- Non-commercial models (F5-TTS English weights, XTTS) are excluded by the licence rule.
- **Decision 2026-12-05: `config.json voice` = `eleven:nPczCjzI2devNBz1zQrb` (Brian) for all English.** Revisit CosyVoice2 only if Rakib asks.

## GitHub tool review (2026-12-05) — Rakib pasted a "16 repos" list and asked which are necessary
Read all 16 READMEs (as untrusted data; all exist). Verdicts:
- **ADDED: rembg** (MIT): `engine/cutout.py`, venv `~/rembg-venv`. Tested end to end on a synthetic image; real-photo quality not yet checked.
- **Already have:** Three.js (3D kit), FFmpeg (assemble/captions/loudness), GSAP + headless Chromium (frame-exact HTML rendering = the same idea as HyperFrames/Remotion).
- **Skipped, with reasons:** HyperFrames (Apache-2.0, HTML->MP4, needs Node 22): duplicates our renderer; its catalog (charts, maps, kinetic captions) is only worth borrowing if a format needs it. Remotion + Remotion Skills: duplicate, and Remotion's licence is not free for larger companies. Blender MCP, ComfyUI: need Blender/GPU, wrong look (our bright flat toon style). EffectCraft: a Rust desktop GUI compositor, not headless. Lottie: JS animated icons, marginal for now. Real-ESRGAN (BSD): only useful for low-res screenshots; torch/basicsr dependency clashes, install on demand. Design prompt packs (Impeccable, Taste Skill, Hallmark, Meng To Skills, unslop): all aimed at website/landing-page design, not video; not installed (they would become instructions for the agent). Ideas can be borrowed by hand into formats/saas-explainer.md if wanted.

## HyperFrames lane + polish checklist (2026-12-05, Rakib: "hyperframes are good, get into it"; "do the last box ones as you suggest")
- **HyperFrames 0.10.15 integrated as a second renderer:** `engine/hf.sh` (pinned, telemetry off, Chromium path). Tested: blank project, `add data-chart` (catalog block animates), `check`, `render --quality draft` (3 s in 10 s, 6 s in 13 s, 1080p/30), and the mp4s cut together with `engine/edit.py` (7.6 s with fade). Catalog = 210 blocks + 239 components, see README "HyperFrames lane". Not wired into `c2v.py`; the lane is: render silent mp4 in `projects/<p>/hf/`, then narration + music through `edit.py`.
- Safety: its README/skills tell agents to send usage telemetry and push `share/publish/cloud`; we do not. Its skills were NOT installed.
- **Design repos (Impeccable, Hallmark, unslop, Taste Skill, Meng To Skills) were not installed.** Their video-relevant ideas are distilled by hand into `formats/polish-checklist.md` (audit -> direction -> ordered passes, the slop-tell list, a "floor" that never ships) and linked from the saas-explainer, product-unveil, english-story and talking-head format guides.
- Known: HyperFrames fell back to slower "screenshot capture" mode (no chrome-headless-shell), fine for now. Bangla text in HyperFrames is untested.

## Voice routing bug and guard (2026-12-06) — NEVER repeat
- Bug: setting `config.json voice` to Brian (English default) made the first run of `projects/bn-solar-farmers` use ElevenLabs for Bangla (credits spent, wrong voice). Cause: `c2v.load()` copies the global `voice` into every script and `voices.backend()` treats a script-level `eleven:` voice as an override of `bn_voice`.
- Fix: `load()` skips `voice` for `lang: bn`; `backend()` only honours a script-level `eleven:` voice. New guard: `python3 engine/c2v.py voice-route projects/<p>` (prints the backend; STOP if Bangla is not IndicF5 or English is not ElevenLabs).
- Rules (also in the bangla-story-video and english-story-video skills): Bangla = IndicF5 `bn_voice`, English = Brian `voice`; run `voice-route` before any `tts`; the first `tts` log line must name the right voice; a Bangla `tts` that ends in seconds is wrong; re-test both languages after editing config/engine; grep every reader of a shared default before changing it.

## bn-solar-farmers (2026-12-06): "পাঁচ কৃষকের এক সোলার পাম্প"
- Story: five farmers share one solar irrigation pump (Salam Chacha, daughter Mina, Naogaon, boro season). Look `lagoon`, seed 41, worlds village/home/paddy(solar)/board, 7 scenes, 28 lines, 261 words, IndicF5 voice, 103.7 s, 1080p/30, -16.4 LUFS. Storyboard hand-tuned from the director's plan (it put a stray "ো" bubble in 03_idea, used the diesel fuel-pump icon for a solar pump, wrong sticker words): always read the stills and fix `scenes/NN.json` before voicing.
- All numbers are illustrative and labelled উদাহরণ (system ৩,০০,০০০ = 5 x ৬০,০০০; diesel ৪০,০০০ per season). No real price, subsidy or rule was checked.
- Whisper small + large-v3-turbo found all words; the only soft spot: "চল্লিশ হাজার" is spoken like "চল্লিশাজার" (scenes 02 and 05). Not yet judged by Rakib's ear; if wrong, add a `bn_say` fix and re-voice those two lines.
- The first tts run wrongly used ElevenLabs (routing bug, see above) and spent credits; the cached ElevenLabs line wavs are harmless (different cache keys).
- Voice generation took ~15 min and render ~6 min on 4 CPU cores (IndicF5 was faster than the old 1 min/line estimate).

## Real data rule (2026-12-06, Rakib: "always check in internet for real life update about any data or price and any assumption, never add dummy data for sensitive info")
Added to all five skills (before the intake step) and `formats/real-data-rule.md`, linked from every format guide. This overrides the earlier habit of marking invented numbers as "উদাহরণ" (bn-solar-farmers, bn-solar-integration, bn-solar-savings used illustrative numbers: those videos must be fixed with verified figures before publishing).

## Real-data check of bn-solar-farmers (2026-12-06): the video FAILS the rule; do not publish or cut down as is
Invented/unverifiable in the current cut: system price ৩,০০,০০০, share ৬০,০০০ x 5, diesel ৪০,০০০ per season per farmer, ৮০,০০০ over two seasons, "pays back in two seasons", and the hook "half the profit goes to diesel". The real Bangladesh model is fee-for-service (IDCOL): a sponsor owns the pump and farmers pay per bigha; no verified pump price and no dedicated 2026 subsidy found.
Verified so far (searched 2026-12-06, re-check before use):
- Diesel Tk 135/litre for December 2026, unchanged from November, after a Tk 20 rise in September 2026 (Dhaka Tribune, The Financial Express).
- Irrigation per bigha, sources disagree, so show ranges with the source named: Tk 400-500 diesel/electric vs about Tk 200 solar (Bagerhat/Jhenaidah, a regional official, Dhaka Tribune 8 Oct 2026); Boro season Tk 3,000-4,000 vs Tk 2,000-2,800 (trade report, older exchange rate); BIDS Tk 4,129 vs Tk 2,946 per bigha for Boro (older study); fuel-shortage spike to Tk 6,000 per bigha in Chuadanga (Financial Express). IWMI: solar charges 20-30% lower.
- About 5,000 solar pumps nationwide as of June 2026 (BADC estimate), solar covers about 1% of irrigated land; IDCOL financed 84% of capacity (1,523 pumps, 42.1 MW, IWMI brief); government plans 45,000 pumps; upfront cost, not running cost, is the barrier; no dedicated solar-irrigation loan or subsidy in this year's budget (The Financial Express analysis).
Proposed fix (awaiting Rakib): rewrite scenes 02/04/05 around the real fee-for-service model and per-bigha ranges with an on-screen source line, drop the made-up group-purchase maths and hook claim, re-voice only changed lines, re-render, then cut the 9:16 reel from the fixed version.

## bn-solar-facts (2026-12-06): "ডিজেলের দাম বাড়ছে, কৃষক কী করবে? সোলার সেচের সত্য তথ্য" — first video under the real-data rule
- 9 scenes, 40 lines, 469 words, 206.4 s (3:26), 1080p/30, -16.5 LUFS, look `comic`, seed 58, IndicF5. Master `projects/bn-solar-facts/bn-solar-facts.mp4` (168 MB); a lighter share copy was made with x264 crf 24 (81 MB). `SOURCES.md` (every figure with publisher, date, URL) goes in the video description; `script.json` has `sources` and `data_checked`.
- Method that worked: read the articles themselves (curl to allowed hosts, text extracted with a small HTML parser), not search snippets; record exact figure + unit + date; drop undated or conflicting numbers (BIDS Tk 4,129 vs 2,946 had no date, so unused); keep wording no stronger than the source ("as low as 3%" -> "সর্বনিম্ন ৩%", "about 1%" -> "প্রায় ১%"); fictional characters labelled "কাল্পনিক চরিত্র", no personal results claimed.
- Engine: any storyboard beat may now carry `"source": "উৎস: …"` (small tag at the top, `recipes.js`); the compare recipe title moved to y 0.17 so it does not collide with it.
- Network: Rakib approved adding hosts to the Default environment: dhakatribune, dawn, thefinancialexpress, solar.iwmi.org, en.prothomalo, unb, bdnews24, jagonews24 and 16 Bangladesh news/official hosts. A second batch of international/SaaS hosts (reuters, bbc, worldbank, iea, irena, pv-magazine, techcrunch…) was rejected by the environments service; add them in Settings if needed. Dhaka Tribune, Dawn and Jagonews answer automated requests with a Cloudflare check: not read, do not bypass. The page-reader subagent (WebFetch) could not resolve the new hosts even after allowing them; curl from the container works.
- Voice: whisper large-v3-turbo shows IndicF5 pronounces ছিয়ানব্বই/আটানব্বই as "…নো বোই" and পঁয়ত্রিশ as "পয়ত্রিশ": that is natural Bangla, not an error. `বারোশো` needed a voice-only respelling (`bn_say`: বারোশো -> বারো শো) or the "শো" was dropped (12 vs 1,200 litres).
- Pre-flight for every Bangla run (see skills): `c2v.py voice-route` -> IndicF5; first tts log line must read `voice: indicf5 bn_male_ref`.

## Rakib's Bangla delivery feedback on bn-solar-facts (2026-12-06)
2. **Place names and loanwords must come out as ONE smooth word**, never split or with an extra vowel: লালমনিরহাট (was "লালো মনিরহাট"), চুয়াডাঙ্গা, ইডকল, বাস্তবে. Respell in `bn_say` (voice only), re-take, re-check. Whenever a word comes out wrong, fix it in `bn_say` and add it to the list in HANDOFF.
3. **A line ending in "?" must sound like a question** (rising intonation), not a plain statement. Tag such lines `"tone": "question"`, then MEASURE the pitch contour of the last syllables of every "?" line (rising F0) and re-take those that fall flat. The real fix is Rakib's recorded `question` reference clip (`EMOTION_RECORDING_GUIDE.md`, `c2v.py ref-add`).
4. **Expression matters as much as words**: excited, worried, serious and question tones must be audible; check them, do not just trust the tag.
5. **Never read the sources aloud, and never end on them.** Sources go in the on-screen tags, `SOURCES.md` and the video description only. **Every Bangla video ends with a short comment hook to the viewer**, in the viewer's voice, for example: আপনার এলাকায় কি সোলার পাম্প আছে? কমেন্টে জানান। / আপনি কী জানতে চান, কমেন্টে লিখুন। / আপনারা কেমন ভিডিও চান, কমেন্টে জানান। The last spoken line is that hook, nothing after it.



## Bangla QA tool and final respellings (2026-12-06)
- `engine/bn_qa.py` + `c2v.py bn-qa <project> [--rounds N]`: measures every IndicF5 line and retakes failures (see skills/bangla-story-video rule 6). Config block `bn_qa` in config.json lists the dental words (সোলার) and one-piece words (লালমনিরহাট, চুয়াডাঙ্গা, ইডকল, বাস্তবে).
- Tested respellings (round 2, 3 takes each): সোলার: "স্সোলার" 6/6 dental (best), "স্ওলার"/"স্‌ওলার"/"স্‌সোলার" mostly dental but flaky, "সসোলার" stutters. লালমনিরহাট: "লাল্‌মনিরহাট" 2/3 clean, plain 1/3, "লাল্মনিরহাট" 0/3. চুয়াডাঙ্গা: "চুয়াডাঙগা" 2/3, plain 1/3. ইডকল: plain 2/3 (best), "ইডকোল" 1/3. বাস্তবে: all pass.
- Questions: first run of bn-solar-facts gave 1 of 3 passing end-rise; each retake passes only about 1 in 5. Record the `question` reference clip.
- Measuring pitch on this synthetic voice: use librosa.pyin with fmin=70, fmax=190 (male range); wider ranges give octave jumps. WORLD (pyworld) pitch re-synthesis did not give a measurable rise; abandoned.
- Whisper word timestamps hallucinate on Bangla, so they are used only to judge a name heard as one word, never for timing.


## Voices and context live on Rakib's own computer, not in git (2026-12-06)
The whole session procedure is `START.md` (repo root): clone from GitHub, setup scripts, fetch only the needed small files from his local folder (`voices/`, `context/`), guards, delivery, and the clutter rules for his computer and for Claude memory. The folder layout template is in `local-template/`.
- **2026-12-07 (Rakib):** his one local folder for everything is `D:\E DRIVE\AI Video Editing\concept2video`. It is his clone of this repo, plus the gitignored `voices/` and `context/`, and it replaces the separate `concept2video-local`. After any commit to `main`, run `git pull --ff-only` there.
