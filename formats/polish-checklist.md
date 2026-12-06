# Polish checklist (anti-"AI look") for SaaS, product-unveil and English story videos

Distilled by hand (Dec 2026) from the ideas in Impeccable (Apache-2.0), Hallmark, unslop and Meng To Skills, which are website-design prompt packs. They are NOT installed; only these video-relevant rules were borrowed. Bangla toon stories keep their own cartoon style: use this for the polished, product-facing formats.

## Run it as passes (unslop's order), after the first draft
1. **Audit:** list every generic tell in the stills before changing anything.
2. **Direction:** one idea that belongs only to this product or story (a colour, a shape, a signature motion). Take it from the real product, not from a template.
3. **Passes, in order:** spacing -> colour -> icons -> copy -> type -> layout -> details -> visuals -> motion. Re-check stills after each.

## Tells to remove (Impeccable's list, adapted to video)
- One font used for everything, especially default Inter/system-ui. Pair a display face with a text face (HyperFrames blocks and `engine/fonts/` have options).
- Purple-to-blue gradients, glossy blobs, "glass" cards on everything.
- Cards inside cards; a rounded-square icon tile above every headline.
- Grey text on a coloured background; low-contrast captions. Phone-size check: type >= 72 px at 1080p, contrast at least 4.5:1 (HyperFrames `check` audits contrast and layout).
- Showing a generic gradient where the real product screen belongs. Show the product (real screenshots, `k.screen`), not decoration.
- Everything animating the same way (all fade-up). Vary easing and direction; one hero motion per shot, the rest quiet.

## Floor (never ship; from Hallmark)
- Unreadable text or contrast; text cut off or outside safe margins (keep 5% margins, 9:16 caption safe zone).
- Invented facts: features, numbers, logos, testimonials, dates (already a house rule; mark placeholders).
- A broken aspect-ratio version (check 9:16/1:1 stills, not just 16:9).
- Flashing/strobe effects faster than 3 per second.

## Finish
- Hold key numbers >= 2 s, end on a clear CTA frame, consistent colour grade across scenes, audio -16 LUFS, a frame montage reviewed before delivery.
