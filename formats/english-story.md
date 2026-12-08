# Format 2: English storytelling video for a professional audience

The English counterpart of the Bangla story format, aimed at an educated, professional audience: founders, business owners, managers, investors, students of business and history. Use it for business strategy, economics, history, psychology and book ideas, plus case studies that lead into Rakib's products. The beat sheet is **hook → context → tension → insight → proof → takeaway → offer (optional) → question**.

## How it differs from the Bangla format
The skeleton is the same (hook, characters, conflict, numbers, payoff, question), but the register changes. This audience rewards credibility and punishes hype.

| | Bangla story (format 1) | English professional (format 2) |
|---|---|---|
| Hook | Impossible-sounding number | Counter-intuitive insight with real stakes ("The most profitable airline in America has never flown a plane it owns.") |
| Characters | Named local characters, broad emotion | Real people and companies (sourced), or a composite labelled as one ("Meet Sara, a café owner, a composite of three real cases") |
| Evidence | Chalkboard হিসাব | Data with an on-screen source line, charts, timelines, maps |
| Tone | Warm, playful, big gestures | Calm authority, dry wit. Fewer jumps and cheers, more looks, points and pauses |
| Visual density | New shot every 2–4 s | New shot every 3–5 s, with key frames held long enough to read a number |
| Offer | Soft, "আপনিও পারেন" | Consultative: "If you run a restaurant, this is exactly the problem Periscale was built for." |
| Length | Reels to 20 min | 2–6 min for YouTube/LinkedIn, 45–75 s cut-downs |

Reference styles to emulate (structure, not looks): Wendover Productions and PolyMatter (one question, answered with a mechanism), Johnny Harris (a personal "why should you care" hook, maps), The Economist and Bloomberg explainers (data with sources, a measured voice), Kurzgesagt (a bright, consistent illustration system).

## Beat sheet (3-minute version; scale for others)

| # | Beat | Time | What happens | Engine |
|---|---|---|---|---|
| 1 | **Hook** | 0–8 s | The surprising fact or decision, stated plainly. One bold line on screen. No logo, no "in this video". | `k.big` (`anim: 'slam'`), a `solid` shot, `k.stat` in a 3D scene for a big number |
| 2 | **Context** | 8–30 s | Who, where, when. Why it matters to someone like the viewer. | `k.sticker('Seattle · 2008')`, `office`/`hall`/`study` bg, globe or map in a 3D scene |
| 3 | **Tension** | 30–60 s | The problem or the bet. What everyone assumed. What it cost. | Character `worried`, `k.ledger` with `bad` rows, a falling chart |
| 4 | **Insight** | 60–120 s | The mechanism in 2–3 steps, named like a framework ("three things they did differently"). | One visual per step: `k.card`, a prop flow with `k.arrow`, `k.device`, 3D `bars` |
| 5 | **Proof** | 120–145 s | The result in numbers, with a source line. | `good` ledger rows, `k.stat` counting up, a source sticker |
| 6 | **Takeaway** | 145–160 s | The lesson as one line the viewer could repeat in a meeting. | `k.big` on `solid`, held for 2+ s |
| 7 | **Offer** (optional) | 160–175 s | Consultative bridge: "If you run X, this is the problem we solve." One proof point, one CTA (a site, "link in the description", "book a demo"). | Brand `solid` shot, `k.big(brand)`, `k.device` with the product, `k.sticker` CTA |
| 8 | **Question** | last 5 s | An open question that invites a considered answer ("Would you have made the same bet?"). | `k.big` |

## Rules
1. **Facts first.** Research before writing and keep a source list. Every number on screen gets a source line (`k.sticker('Source: World Bank, 2024', {size: 22, x: 0.86, y: 0.08})`). Never invent a statistic. If one isn't findable, cut the claim.
2. **Narrate in your own words.** Never quote book text at length.
3. **Real people and companies:** describe only what's documented. Mark composites as composites. Characters stay generic cartoons, never a likeness of a real person.
4. **One question per video,** answered by the end.
5. **Offer rules** are as in format 1: real facts only, `[PLACEHOLDER: …]` for missing ones, and the customer as the hero. Never invent features.
6. **Restraint in animation:** fewer emoji props (at most one per shot), no confetti except at the payoff, and moods `neutral`/`smug`/`worried`/`happy` over `shock`/`grin`. The look stays bright (Rakib: never dark or low-mood).
7. **Data visuals:** a scene can switch to the 3D kit with `"style": "3d"` on that scene in script.json (toon is the video default). Use it for charts (`k.bars`, `k.stat`), globes and maps (`k.globe`, `arcCurve`) and networks. Keep the theme consistent with the toon palette.

## Production (engine: concept2video)
- **Script:** start from `templates/english-story/script.json`, with `"style": "toon"`.
- **Voice:** Google Chirp 3 HD **Sadaltager** (`"voice": "chirp:Sadaltager"`, the `config.json` default, at `chirp_speed` 1.0; second choice Rasalgethi) since 2026-12-08: free for the first 1 million characters a month. Rakib dropped ElevenLabs Brian (`eleven:nPczCjzI2devNBz1zQrb`) because 10,000 credits lasted only about 3 videos; use Brian only when he names it. The offline fallback is Kokoro `am_michael` at `voice_speed` 1.2.
  - Check every line with Whisper base.en.
  - Fix misheard names with `say` overrides or `brands` (Periscale → "Perry-scale").
  - Spell out acronyms in `say` ("A I") and keep `text` clean ("AI").
  - Rephrase lines that blur.
- **Pacing:** 150–170 wpm, `sentence_gap` 0.25–0.35. A new shot every 3–5 s. Hold a number on screen for at least 2 s.
- **Places:** `office`, `study`, `hall`, `palace`, `prison`, `restaurant`, `kitchen`, `shop`, `village`, `sky`, `night`, `space`, `board`, and `solid` for statements.
- **Cast:** `boss worker woman scholar owner chef waiter cashier diner diner2 guest king noble guard`, or a spec (`outfit: 'suit'`, `glasses: true`). Characters at scale 1.1–1.4.
- **Music:** `curious` at 0.22 for analysis, `uplifting` for the payoff, `upbeat` at 0.24 under the offer. Sound effects at 0.3 (more restrained than Bangla).
- **Aspect:** 16:9 for YouTube. For LinkedIn, also export 1:1 or 4:5 (`"width": 1080, "height": 1350`) with captions on, since most viewers watch muted.
- **Delivery:** check stills, then verify the duration, −16 LUFS and a frame montage. Deliver the mp4 and srt, plus a title, a description with the source list and chapters, and a LinkedIn post text.

## Examples
`examples/law-1-toon/` (book idea, 30 s) and `examples/periscale-restaurants/` (business story with offer, 1:30).

## Polish and data visuals
Run `formats/polish-checklist.md` on the stills. For charts, bar-chart races and maps, a HyperFrames catalog block (`engine/hf.sh`, README "HyperFrames lane") is an alternative to the 3D kit; cut it in with `engine/edit.py` and keep the source sticker on every number.

## Real data rule
Every number and assumption must be verified on the internet first, never dummy data: see `formats/real-data-rule.md` (Rakib, 2026-12-06).
