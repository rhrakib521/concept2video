# Format 3: polished SaaS explainer (English)

High-end product explainers for Periscale, MITA and other products, in the style of top SaaS brands' product videos. They are bright, animation-heavy and screenshot-rich, with **English keywords designed onto every shot**. The beat sheet is **pain → promise → features on real screens → proof → CTA**.

## The look (what "polished" means here)
- **Light, premium canvas:** the `daylight` theme (white to pale blue, dark ink), with the brand colour as the only strong accent (`brand.colors[0]`, e.g. #2563eb for Periscale).
- **Real product screens** in browser or phone frames that float with soft shadows. Every feature shot pushes in on the exact element that matters, with a spotlight ring and a label.
- **Keyword typography:**
  - A 2–5 word headline per shot, with the keyword in the accent colour (`k.headline('Every order, *one place*')`).
  - 1–2 keyword chips around the screen (`k.chip('Real-time')`).
  - Keywords must be **real feature words** from Rakib's material.
- **Motion:** something moves every 1–2 s (a screen enters, a push-in, a chip pops, a spotlight lands). The picture changes every 3–5 s. Camera pull-backs before cuts and `k.flash` on the beats of a launch-style section.
- **Optional story bits:** a scene can switch to cartoon with `"style": "toon"` (per scene) for the customer's pain, using the restaurant/office cast. Keep it to the first 10–20 s.

## Beat sheet (90 s; scale for 60–150 s)

| # | Beat | Time | What happens | Engine |
|---|---|---|---|---|
| 1 | **Pain** | 0–8 s | The customer's problem in one vivid moment (orders lost across five apps), not the logo. | toon scene (`restaurant`, `office`) or kinetic `k.title` on daylight |
| 2 | **Promise** | 8–15 s | Product name plus a one-line promise. | `k.logo(src or text)`, tagline, `k.flash` |
| 3 | **Features** (3–5) | 15–75 s | One feature per beat (10–15 s each): keyword headline → screenshot → push in → spotlight → chips. | `templates/saas-explainer/scenes/feature.js` |
| 4 | **Proof** | 75–85 s | Real numbers (`k.stat` counting up) or a real customer quote. None? Skip it. Never invent. | `k.stat`, `k.card` |
| 5 | **CTA** | 85–90 s | One action and the URL. | `k.cta('Run your restaurant on Periscale', {button: 'Book a demo', url: 'periscale.com'})` |

## Screens: where they come from, best first
1. **Rakib's screenshots or screen recordings** of the real product. Ask for 1440×900 (or 2× for crisp zooms), clean demo data, and **no real customer data**. Put them in `projects/<p>/assets/`.
2. **Recorded footage** with `engine/record.py` (scripted clicks, real cursor path), then `k.screen(mp4, {cursor, anchors})`. See the README.
3. **An HTML mock** in `projects/<p>/mock/` when the product screen doesn't exist yet. Mark it as a placeholder in the reply, and in the video too if it will be published.

**Placing zooms and spotlights:** coordinates are fractions of the screenshot. Measure them, never guess:
- From a mock: `python3 engine/locate.py projects/<p>/mock/index.html "#accept" --shot projects/<p>/assets/orders.png` (it saves the exact screenshot it measured).
- From a supplied image: measure on a still (fraction = (pixel − screen edge) / screen size).

## Rules
- **Features come only from Rakib's material:** his voiceovers, site, screenshots and docs. Never invent features, numbers, logos or testimonials. Mark placeholders as placeholders.
- **One feature per shot.** Each one ends with the benefit said in plain words.
- **Keep the screen ≤ 0.64 of the frame width** so captions stay clear. The headline goes top-left and chips go in the side margins.
- **Brand:** pronunciation in `config.json` `brands` (Periscale → "Perry-scale"). Use the brand colour. Use the real logo only when Rakib supplies the file; otherwise a text wordmark.

## Production (engine: concept2video)
- **Script:** start from `templates/saas-explainer/script.json` (3D kit with the `daylight` theme; the pain scene is toon).
- **Voice:** Google Chirp 3 HD Sadaltager (`chirp:Sadaltager`, the house English voice since 2026-12-08), confident and unhurried at 155–175 wpm. Sadaltager at the house speed 1.1 runs about 200 wpm in-line, so set `"chirp_speed": 1.0` (or 0.95) in the script if it feels rushed. Fallback: Kokoro `am_michael` at 1.2. Run Whisper base.en on every line and spell out acronyms in `say` ("A I").
- **Music:** `upbeat` at 0.26. Sound effects at 0.4. Ducking is automatic.
- **Render:** `{"scale": 0.75, "msaa": 2}` on CPU. Check stills of every feature beat at the spotlight moment before rendering.
- **Exports:** 16:9 master, a 30 s cut-down (pain → 2 best features → CTA), and 1:1 / 9:16 for social via `engine/edit.py`.
- **Delivery:** verify the duration, −16 LUFS and a frame montage. Deliver the mp4 and srt, plus a list of every placeholder and every screen source.

## Examples
- `examples/periscale-restaurants/`: toon use-case story with `k.device` mock-ups, 1:30.
- `examples/saas-demo/`: recorded footage with a cursor.
- `examples/saas-screens/`: a screenshot on the daylight theme with push-in, spotlight and chips (verified stills; `timings.example.json` lets you run `stills` without a voice).

## Polish and extra motion
Run `formats/polish-checklist.md` on the stills before delivering. For extra motion graphics (charts, device stages with a cursor, count-ups, before/after wipes, transitions) render a catalog block with the HyperFrames lane (`engine/hf.sh`, README "HyperFrames lane") and cut it in with `engine/edit.py`.

## Real data rule
Every number and assumption must be verified on the internet first, never dummy data: see `formats/real-data-rule.md` (Rakib, 2026-12-06).
