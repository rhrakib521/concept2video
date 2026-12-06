// One feature beat: keyword headline → screenshot in a frame → push in on the feature → spotlight → keyword chips.
// Copy per feature and change FEATURE. Coordinates are fractions of the screenshot: measure them with
//   python3 engine/locate.py <mock.html|url> "<css selector>" --shot assets/<name>.png
// or from a still (fraction = (pixel − screen edge) / screen size).
const FEATURE = {
  headline: 'Every order, *one place*',             // 2–5 words, *accent* on the keyword
  shot: '/projects/<slug>/assets/orders.png',       // Rakib's screenshot (or a mock clearly marked as a placeholder)
  url: 'app.example.com', frame: 'browser',         // 'browser' | 'phone'
  focus: { x: 0.91, y: 0.36, scale: 1.8 },          // where to push in
  spot: { x: 0.91, y: 0.36, w: 0.07, h: 0.06, label: 'Accept' },
  chips: [['Real-time', 0.14, 0.42], ['Multi-channel', 0.86, 0.62]],   // only real feature words
};

export default async function (k) {
  const { cue } = k; const D = k.duration;
  k.camSet([0, 0, 16], [0, 0, 0]);
  k.headline(FEATURE.headline, { at: 0.15, y: 0.1 });
  const scr = k.screen(FEATURE.shot, { at: 0.3, w: 0.62, x: 0.5, y: 0.56, url: FEATURE.url, frame: FEATURE.frame });
  FEATURE.chips.forEach(([t, x, y], i) => k.chip(t, { at: 0.9 + i * 0.3, x, y }));
  const push = k.cues.length > 1 ? cue(1) : 1.6;
  k.zoom(scr, push, { ...FEATURE.focus, dur: 1.2 });
  k.spot(scr, { at: push + 1.0, out: D - 0.3, ...FEATURE.spot });
  k.zoom(scr, D - 1.4, { x: 0.5, y: 0.5, scale: 1, dur: 1.0 });   // pull back before the cut
}
