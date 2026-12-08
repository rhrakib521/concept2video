# Format 4: product unveiling film (international agency style, English)

A short, music-led launch film for a new product or a major release (MITA, Periscale modules, Solarynth offers), in the style of international product launches (Apple, Linear, Stripe, Notion, Framer). **The music drives the edit**: every cut lands on a beat, the type does most of the talking, and the product reveal hits on the drop. The beat sheet is **tease → reveal → feature montage → hero line → CTA**.

## The grammar
- **Music first.** Choose the track, then cut to it. Cards change every 2 beats in the tease (faster just before the reveal). The reveal holds 8 beats, features 4–8 beats each, and the CTA holds to the end of the track.
- **Type as narration.** One idea per card, 1–4 words, huge and tightly set, with one accent word in the brand colour (`*keyword*`). Never a paragraph.
- **Hard cuts on the beat**, a colour flash on the big moments (reveal, CTA), and slow camera drift inside a held shot. Nothing jitters.
- **The product looks premium.** Screens float with soft shadows, push in on one element per feature, and use macro crops of real UI.
- **Restraint:** one accent colour, lots of whitespace, no emoji props, no cartoon characters (unless the brand is playful), no sound effects except on the reveal.
- **Bright by default:** the `daylight` theme (Rakib's preference). A dark "keynote" look (`midnight` theme) only when he asks for it.
- **Voice is optional.** Most launch films are text-only. A short founder line or the house voice (Chirp Sadaltager) can sit on the hero line.

## Beat sheet (≈ 30–45 s at 100–128 bpm; scale to 60–75 s)

| # | Beat | Length | What happens | Engine |
|---|---|---|---|---|
| 1 | **Tease** | 8–16 beats | The pain in fragments: one word per card ("Orders." "Payments." "Five different apps."). Faster cards build into the drop. | `k.title` per cue, hard-cut with `k.tl.set(card, {opacity: 0}, cueEnd(i))`, tint `k.flash` |
| 2 | **Reveal** | 8 beats | On the drop: flash in brand colour, then logo/wordmark with a light sweep and a one-line promise. | `k.flash(beat(0))`, `k.logo(src or text, {tagline})`, glass tiles `k.rbox` popping on beats |
| 3 | **Feature montage** | 3–5 × 4–8 beats | One feature per cue: keyword headline, screen push-in on the beat, spotlight, one chip. | `k.screen(png/mp4)`, `k.zoom`, `k.spot`, `k.chip`, `k.headline` |
| 4 | **Hero line** | 4–8 beats | The promise restated, bigger ("One screen. Every order."). Optional voice line. | `k.title`, `k.stat` for one hard number |
| 5 | **CTA** | 8 beats to the end | "Available today" or the date, a button and the URL. The music resolves. | `k.cta(line, {button, url})` |

## Music
- **Best:** a track Rakib licenses for commercial use (Artlist, Epidemic Sound, Musicbed, or a commissioned piece). Put it in `projects/<p>/assets/` and record the licence in script.json `music_license`. **Never download music without a clear licence.**
- **Pick:** 100–128 bpm, with a clear build and drop or lift around 8–12 s, and an ending that resolves.
- **Draft without a track:** `"music": "upbeat", "beat_sync": true` cuts to the engine's own generated bed (108 bpm). It's fine for a draft, but a licensed track makes it feel agency-grade.

## Engine (music mode)
- `"music_file": "assets/track.mp3"`: the engine detects tempo and the first downbeat automatically (verified: tempo within 0.03 bpm, phase within one frame). Override with `"bpm"` and `"beat_offset"` if the detection is ever wrong (check: `python3 -c "import sys; sys.path.insert(0,'engine'); import c2v; print(c2v.detect_beats('track.mp3'))"`).
- **Text-only cues:** `{"text": "Orders.", "silent": true, "beats": 2}` (or `"dur": 1.2`). Silent cues get no voice, no caption and no gap. Spoken lines keep their natural length.
- **Every scene ends exactly on a beat.** Inside a scene, `k.beat(i)` is the i-th beat and `k.beats` lists them all, so pops, zooms and flashes can land on beats too.
- `music_volume` 1.0 for text-only films (the mix is loudness-normalised to −16 LUFS). About 0.35 if there is a voice.
- `"captions": false` (the type is the message), `"sfx": false`.

## Rules
- **Real product only:** real screens from Rakib, or mock-ups clearly marked as placeholders. Never invent features, numbers or launch dates.
- **One message per card.** Check that every card is readable at phone size (at least 72 px type for 1080p).
- **The logo** is used only when Rakib supplies the file; otherwise a text wordmark.

## Deliverables
- A 16:9 master (30–75 s).
- 9:16 and 1:1 social versions (re-frame with `engine/edit.py`, or set `"width"`/`"height"` and re-render).
- A 6 s bumper (reveal and CTA only).
- A poster frame for the thumbnail.

Verify the duration, −16 LUFS and a frame montage, and check that the cuts land on beats.

## Example
`examples/product-unveil/` (MITA, 22 s, 4 scenes, beat-synced to the generated `upbeat` bed). A licensed-track test of the same film measured its cuts within one frame of the beat.

## Polish and extra motion
Run `formats/polish-checklist.md` on the stills. Transitions, light leaks, flares and logo outros from the HyperFrames catalog (`engine/hf.sh`, README "HyperFrames lane") can be rendered silent and cut on the beat with `engine/edit.py`; keep every cut on a beat.

## Real data rule
Every number and assumption must be verified on the internet first, never dummy data: see `formats/real-data-rule.md` (Rakib, 2026-12-06).
