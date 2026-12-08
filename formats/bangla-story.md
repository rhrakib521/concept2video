# Format 1: Bangla storytelling video (বাংলা অ্যানিমেশন স্টোরি)

Story-led cartoon videos in Bangla for a broad Bangladeshi audience: business, money, solar, Periscale, Bangladesh or world history. The beat sheet is **hook → problem → solution → payoff → offer (optional) → question**.

There are two modes:
- **Story only:** education or brand awareness. It ends with the lesson and a question.
- **Story + offer:** the story leads naturally into what Rakib's company can do (Solarynth, Periscale, MITA). The story is about 80% of the video and the offer about 20%.

## Why this works (evidence)
This is learned from the FinPro Bangla page (Nov 2026). Its story video "কেজিতে মাত্র ১ টাকা লাভে কোটিপতি" got 288K views in a day, while its list videos got 200–600.
1. **A hook that sounds impossible:** a specific number that contradicts common sense ("কেজিতে ১ টাকা লাভে কোটিপতি"). It goes in the title, on the thumbnail and in the first line.
2. **Named characters with a conflict:** for example মজিদ চাচা (1% margin) vs ভাতিজা সাকিব (30% margin). The whole video answers one question.
3. **Places viewers know:** খাতুনগঞ্জ at 4 AM, a village shop, a rice mill, a flood day, load-shedding. Characters wear টুপি, পাঞ্জাবি, শাড়ি, হিজাব.
4. **Numbers on a chalkboard:** concrete হিসাব on the `board` background with `k.ledger`.
5. **An emotional beat:** trust ("মুখের কথাই গ্যারান্টি"), loss, family.
6. **A question to the viewer at the end.** FinPro didn't ask one and got very few comments.

What failed for them: generic lists ("৫টি সম্পদ"), one presenter on a plain background, English-only titles, typos in titles, and no short cut-down.

## Beat sheet

The timings are for a 60–90 s reel. Scale them up for long versions.

| # | Beat | Time | What happens | Engine |
|---|---|---|---|---|
| 1 | **Hook** | 0–5 s | The problem at its most dramatic, or an impossible number, plus a big Bangla headline. No logo, no greeting. | `k.big(..., {anim:'slam'})`, `k.stamp`, fast `pop`/`zoom` cuts |
| 2 | **Problem** | 5–25 s | A named character, a place and a time ("নরসিংদীর এক গ্রামে…"). Show what it costs in taka. | `village`/`shop`/`restaurant` bg, `k.sticker(place)`, `k.ledger` with `bad` rows, mood `worried`/`sad` |
| 3 | **Turn** | 25–35 s | A second character brings the idea (ভাতিজা, বন্ধু, বাবার পুরনো কথা). | Two-shot, `.talk`, `.point`, `light-bulb` prop |
| 4 | **Solution** | 35–60 s | The mechanism in 2–3 "রহস্য"/steps. Each step gets one visual: a ledger, a prop flow with arrows, or a phone screen. | `board` + `k.ledger`, `k.arrow`, `k.device` |
| 5 | **Payoff** | 60–72 s | Life after the change, with the number that changed. | `good` ledger rows, `.cheer`, `k.confetti`, mood `grin` |
| 6 | **Offer** (optional) | 72–85 s | "আপনার দোকানেও কি এমন হয়?" → the company as the guide, not the hero. Say what it offers (at most 3 points), one real proof point, and one clear next step (ইনবক্স / হোয়াটসঅ্যাপ / কল). | `solid` brand-colour shot, `k.big(brand)`, `k.sticker` per point, `k.device` (WhatsApp mock-up), `k.card` for the contact line |
| 7 | **Question** | last 3–5 s | "আপনি হলে কী করতেন? কমেন্টে লিখুন।" plus follow. | `k.big`, `.wave` |

Without an offer, beat 6 becomes **the lesson in one line** ("রোদ প্রতিদিন আসে, কাজে লাগানোটাই আসল।").

## Offer rules (Bangladeshi audience)
- **Earn it first.** The offer comes only after the payoff. A hard sell in the first half kills trust and watch time.
- **The customer is the hero, the company is the helper.** Say "রহিম চাচার মতো আপনিও…", not "আমরা সেরা কোম্পানি".
- **Use only Rakib's real facts:** products, prices, warranty, coverage areas, customer numbers. Mark anything missing as `[PLACEHOLDER: …]` on screen and in the script, and list it in the reply. Never invent features or results.
- **One call to action**, and say it in words too: "ইনবক্সে 'সোলার' লিখুন" or a phone or WhatsApp number shown large. Use the logo only when Rakib supplies the file; otherwise a wordmark with `k.big`.
- **Trust signals that work locally:** a local name or place, a warranty, after-sales service, "বিনা খরচে সাইট ভিজিট". Use them only if they're true.
- **Brand pronunciation:** use `brands.<name>.say_bn` in `config.json` (Periscale → পেরিস্কেল).

## Intake (ask before writing, only for what is missing)
1. Topic and the one question the video answers.
2. Mode: story only, or story + offer? If offer: the product, 1–3 offer points, a proof point, the CTA channel, the logo file and the brand colour.
3. Length (reel 60–90 s, mid 3–5 min, or long 10–20 min with chapters) and aspect (16:9, or 9:16 for reels).

## Production (engine: concept2video, `"style": "toon"`, `"lang": "bn"`)
- **Start from** `templates/bangla-story/script.json`. It has one scene per beat, so delete `06_offer` for story-only videos.
- **Voice:**
  - **Default: `indicf5:bn_male_ref`**, which is IndicF5 cloned from Rakib's own recording (`voices/bn_male_ref/ref.wav` + `ref.txt`). Rakib: "this voice for bangla is perfect, make it default for all my uses".
  - Settings live in `config.json`: `indicf5_speed` 1.2, `indicf5_nfe` 32, `indicf5_cfg` 2.0. A fresh machine needs `engine/setup_indicf5.sh`.
  - **Pronunciation fixes** go in `config.json` `bn_say`. These are voice-only respellings in Bangla letters, never Hindi (`সোলার`→`স্সোলার`, `বসল`→`বসলো`; full list in the skill's "Bangla delivery rules"). Captions keep the real spelling. Unchecked loanwords: প্যানেল, ব্যাটারি, লোডশেডিং.
  - **No backup Bangla voice.** If IndicF5 or Rakib's clip is unavailable, stop and tell him; never swap to an English voice (Chirp or ElevenLabs Brian) unless he asks in the same message. Coqui was rejected and removed: never reinstall it.
  - Write numbers as words in the narration (use the `say` field when captions should show digits).
  - Check every line with whisper-small (`language: bengali`, `no_repeat_ngram_size: 3`). It writes Devanagari, so compare by sound. Rakib's ear decides naturalness.
  - Speed is about 1 min per line on 4 CPU cores. Don't run other heavy jobs in parallel.
  - Never pitch-shift, time-stretch or gate the voice: that brings back the "electrical" artefacts Rakib rejected.
- **Pacing:** about 150–170 Bangla words a minute, with breath pauses of about 0.45 s between phrases. A new shot every 2–4 s (`k.shot`, cut on `k.word(i, 'শব্দ')`). Characters stay large (scale 1.2–1.5).
- **Places:** `village`, `shop` (`dark` for load-shedding, `solar`, `night`, `sign`), `board`, `restaurant`, `kitchen`, `office`, `night`, `sky`, and `solid` for headline and brand shots.
- **Cast:** `chacha` (টুপি, পাঞ্জাবি, দাড়ি), `rafi` (young man), `apa` (শাড়ি), `hijabi`, `bhai`, `boy`, or a custom spec (`{outfit:'panjabi'|'saree', hat:'tupi', hair:'hijab', beard:true, …}`).
- **Text:** Bangla headlines with `k.big('…|*হাইলাইট*')`, places with `k.sticker`, হিসাব with `k.ledger`. Numbers on screen use Bangla digits (১,৮০০ টাকা). Check every Bangla word on screen for typos.
- **Sound:** music `curious` or `playful` at 0.22 (`upbeat` at 0.24 for the offer scene). Sound effects at 0.4.
- **Delivery:** check stills, then verify the duration, −16 LUFS and a frame montage. Deliver the mp4 and srt, plus a Bangla title, a thumbnail line and a caption with chapters for long versions.
- **Distribution:** make 2–3 vertical 45–60 s cut-downs of the strongest scene (`engine/edit.py`, 9:16).

## Topic bank
- **Solar (Solarynth):** a load-shedding shop, an irrigation pump, net-metering income.
- **Periscale:** a restaurant owner's Friday night.
- **Business secrets:** wholesale, the credit trap, the cash cycle.
- **Bangladesh history:** 1971 stories, the Muslin trade, the Sundarbans.
- **World history:** told as stories about one person.

## Example
`projects/bn-solar-savings-indicf5/` (full story, 102 s, Rakib's IndicF5 voice, 1080p, −16.1 LUFS) and `examples/bn-story-solar/` (7-line demo).

## Variety (every video different)
Do not reuse the last video's look, background order or cast. Run `c2v.py plan <project> --seed <new> [--look <name>]`, preview with `C2V_FAKE_TTS=1 c2v.py preview`, and tune `scenes/NN.json`. Looks: sunny, paper, comic, pastel, retro, candy, lagoon (all bright). New worlds: paddy, river, bazaar, city, home, rooftop, school (plus village, shop, board, sky, night, solid). Recipes: slam, scene, closeup, quote, crowd, ledger, flow, compare, phone, chart. See README "Variety engine".

## Real data rule
Every number and assumption must be verified on the internet first, never dummy data: see `formats/real-data-rule.md` (Rakib, 2026-12-06).

## Bangla delivery rules
See the "Bangla delivery rules" section of the bangla-story-video skill (সোলার dental s, one-word place names, rising question tone, no sources read aloud, always end with a comment hook). Added 2026-12-06 at Rakib's request.
