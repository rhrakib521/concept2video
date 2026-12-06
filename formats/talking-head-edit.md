# Format 5: talking-head edit, agency style (Bangla and English)

Editing Rakib's own recordings (to-camera talks, interviews, shoots) into polished videos in the style of international creator and brand agencies:
- tight jump cuts with no dead air
- punch-ins that hide the cuts
- big word-by-word captions with highlighted keywords
- a clean lower third
- B-roll and product screens over the voice
- a gentle voice clean-up and a consistent grade
- a 16:9 master plus a face-centred 9:16 reel

The pipeline is **transcribe → correct → align → plan → render** (`engine/talk.py` + `engine/edit.py`).

## What makes it look "agency"
1. **Cold open:** start on the strongest 3–7 s line (move that clip to the front in edit.json), then the intro.
2. **No dead air:** pauses over 0.4 s are cut, leaving 0.12 s of breath. Fillers (um/uh, উম/হুম) are cut out.
3. **Punch-ins on cuts:** alternate 100 % / 112 % framing on the face, and +8 % on keyword lines, so jump cuts feel intentional.
4. **Captions people read with the sound off:**
   - 2–3 words at a time on vertical, 3–4 on landscape
   - the spoken word lights up (yellow) and keywords stay green
   - Hind Siliguri for Bangla, Inter for English
   - they sit in the lower-middle safe zone on 9:16
5. **Lower third** in the first 4 s: the name and title exactly as Rakib gives them.
6. **Visual change every 5–10 s:** a punch-in, a B-roll cut (product screens, rendered engine scenes, Rakib's own footage) or a picture-in-picture card. The speech keeps playing underneath.
7. **Sound:**
   - a gentle clean-up (`voice_polish: light`: high-pass, light FFT de-noise, 2:1 compression; no gate, RNNoise or de-esser, which cause artefacts)
   - music, if any, low (0.08–0.12) and ducked
   - −16 LUFS
8. **Grade:** `clean` (or `warm`). Never heavy.

## Captions must be correct (Bangla especially)
Whisper large-v3-turbo (faster-whisper, int8) gives good **word timings** in both languages. English **text** is reliable. Bangla text is phonetic and often wrong (সূর্য → "সুর জো", বিদ্যুৎ → "বিদ দুতোরি"), and it can degenerate at phrase ends.
- **Never burn the draft Bangla transcript.**
- Correct it: use Rakib's script if he read one, otherwise fix the draft from context (keep his actual words, fix only the spelling). Then run `talk.py align`, which lays the correct words onto the ASR timings. Verified: 23/23 words on the reference clip, including merges like প্রতি+দিন → প্রতিদিন.
- **Show Rakib the caption text** (plan prints it) before rendering.
- Bangla captions must burn through `captions.burn_filter` (ffmpeg `ass` with `shaping=complex`). The plain `subtitles` filter breaks কার and যুক্তাক্ষর (সেই → সইে).

## Pipeline
```bash
python3 engine/talk.py transcribe uploads/talk.mp4 --lang bn          # → talk.words.json + talk.transcript.txt (draft)
#   correct talk.transcript.txt → uploads/talk.correct.txt  (or use Rakib's script)
python3 engine/talk.py align uploads/talk.mp4 uploads/talk.correct.txt  # → talk.aligned.json
python3 engine/talk.py plan uploads/talk.mp4 --lang bn --project projects/talk-x \
    --keywords "সোলার,বিদ্যুৎ" --name "<as Rakib gives it>" --title "<as Rakib gives it>"
#   review projects/talk-x/edit.json: reorder clips for a cold open, delete flubbed takes, add "overlays" for B-roll
python3 engine/edit.py projects/talk-x/edit.json                       # → out/<name>_edit.mp4 + _9x16.mp4 + .srt
```
- **Retakes:** if Rakib restarts a sentence, the transcript shows it twice. Delete the earlier take's clip in edit.json.
- **B-roll:** `"overlays": [{"src": "projects/x/build/scenes/02.mp4", "at": 12.4, "dur": 3, "pos": "full"}]`, with `pos` "full" or "pip". Times are on the edited timeline: read them from `captions_words.json`. Good sources:
  - product screenshots
  - toon or SaaS scenes rendered by this engine (`k.big` stat cards, `k.ledger`)
  - Rakib's own footage
  - licensed stock only
- **Speed:** on 4 CPU cores, about 0.5× real time for English and 4× real time for Bangla. Rendering takes seconds per minute. RAM is about 2.2 GB.

## Recording tips to give Rakib (better input, better edit)
- 1080p or 4K at 30 fps, camera at eye level, face light from a window or a softbox, plain background with some depth.
- A lavalier or a phone close to the mouth, in a quiet room, with no music playing.
- 1 s of silence before the first word and after the last.
- For a fluffed line: pause, then restart the whole sentence (easy to cut).
- If he has a script, send it too: Bangla captions become exact with no correction pass.

## Limits (honest)
- The 9:16 crop is centred on the speaker's **median** face position (OpenCV), not tracked frame by frame. If he walks around, set `"reframe": {"x": …}` per video or keep the blurred-fill export.
- B-roll placement is chosen by Claude or Rakib, not automatic.
- No sound effects on punch-ins yet.
- Optional upgrade for Bangla text: AI4Bharat IndicConformer (MIT) is gated on Hugging Face. Rakib's token isn't approved yet.

## Verified (Nov 2026)
- **Bangla:** 14.3 s raw → 9.8 s edited (4.5 s of pauses cut), 3 clips, keyword punch-in, correct Bangla captions in 16:9 and 9:16 (face-centred), lower third, full and picture-in-picture B-roll, −16.7 LUFS.
- **English:** 38.6 s → 30.0 s, 5 clips, transcribed in 17.5 s.

## Optional: caption and lower-third styles
The HyperFrames catalog has many word-highlight caption styles and lower thirds (`caption-*`, `lt-*`). Bangla captions must still burn through `engine/captions.py` (complex shaping); use HyperFrames styles only for English, or check the Bangla render on a still first.

## Real data rule
Every number and assumption must be verified on the internet first, never dummy data: see `formats/real-data-rule.md` (Rakib, 2026-12-06).
