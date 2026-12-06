// Reveal: flash on the downbeat, glass tiles pop in on successive beats, logo/wordmark with a light sweep and tagline.
export default async function (k) {
  const { beat } = k;
  k.camSet([0, 0, 15], [0, 0, 0]); k.rig.drift = 0.15;
  k.flash(beat(0), { color: k.color(0), dur: 0.5 });
  for (let i = 0; i < 8; i++) {
    const t = k.rbox(2.2, 1.4, 0.12, k.color(i % 2), { opacity: 0.28, rough: 0.25, emissive: 0.15 });
    t.position.set((k.rand() - 0.5) * 18, (k.rand() - 0.5) * 9, -4 - k.rand() * 7); t.rotation.set((k.rand() - 0.5) * 0.5, (k.rand() - 0.5) * 0.8, 0);
    k.scene.add(t); k.pop(t, beat(i % 4) + 0.02); k.bob(t, { amp: 0.2, freq: 0.3, phase: i });
  }
  k.logo(null, { text: k.cues[0].text, size: 520, at: beat(0, 0.05), tagline: 'Run your restaurant from one screen', y: 0.46 });
  k.cam(beat(4), { pos: [0, 0, 13.5], look: [0, 0, 0], dur: 4 * (beat(1) - beat(0)) });
}
