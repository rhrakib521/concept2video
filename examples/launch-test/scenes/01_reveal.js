export default async function (k) {
  const { cue, THREE } = k;
  k.dust({ count: 1600, spread: 60, opacity: 0.6 });
  k.camSet([0, 0, 14], [0, 0, 0]); k.rig.drift = 0.2;
  // floating glass tiles behind the logo
  for (let i = 0; i < 9; i++) { const t = k.rbox(2.2, 1.4, 0.15, k.color(i % 3), { opacity: 0.35, rough: 0.2, emissive: 0.25 });
    t.position.set((k.rand() - 0.5) * 18, (k.rand() - 0.5) * 9, -4 - k.rand() * 8); t.rotation.set((k.rand() - 0.5) * 0.6, (k.rand() - 0.5) * 0.9, 0); k.scene.add(t); k.pop(t, 0.2 + i * 0.08); k.bob(t, { amp: 0.25, freq: 0.3 + k.rand() * 0.3, phase: i }); }
  k.flash(cue(0, 0.05));
  k.logo(null, { text: 'MITA', size: 520, at: cue(0, 0.1), out: cue(1, -0.2), tagline: 'Run your restaurant from one screen', y: 0.46 });
  const [a, b, c] = await Promise.all(['shopping-bag', 'credit-card', 'users'].map(k.icon));
  k.featureGrid([{ title: 'Orders', body: 'Website, phone, counter', icon: a }, { title: 'Payments', body: 'bKash, cards, cash', icon: b }, { title: 'Customers', body: 'Every question, answered', icon: c }],
    { at: cue(1, 0.1), out: cue(2, -0.3), y: 0.5, w: 400 });
  k.flash(cue(2, 0.0), { color: k.color(1) });
  k.cta('Start free today', { at: cue(2, 0.1), button: 'Try MITA free', url: 'mita.ai', y: 0.48, size: 104 });
}
