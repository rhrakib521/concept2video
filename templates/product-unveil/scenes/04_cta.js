// CTA: flash, one line, button, URL; hold to the end of the music.
export default async function (k) {
  const { beat } = k;
  k.camSet([0, 0, 16], [0, 0, 0]);
  k.flash(beat(0), { color: k.color(0), dur: 0.4 });
  k.cta(k.cues[0].text, { at: beat(0, 0.05), button: '[PLACEHOLDER: button]', url: '[PLACEHOLDER: url]', y: 0.48, size: 110 });
}
