// Features: the product screen glides in; each cue = one feature (headline + push-in + spotlight + chip on the beat).
const SHOT = '/projects/<slug>/assets/<screen>.png';
// Measure focus/spot targets with: python3 engine/locate.py <mock.html|url> "<selector>" --shot assets/<screen>.png
const FEATURES = [
  { focus: { x: 0.45, y: 0.5, scale: 1.25 }, chip: ['Real-time', 0.15, 0.45] },
  { focus: { x: 0.91, y: 0.36, scale: 1.9 }, spot: { x: 0.91, y: 0.362, w: 0.07, h: 0.06, label: 'Accept' }, chip: ['One tap', 0.85, 0.62] },
];
export default async function (k) {
  const { cue, cueEnd, beat } = k; const per = beat(1) - beat(0);
  k.camSet([0, 0, 16], [0, 0, 0]);
  const scr = k.screen(SHOT, { at: 0.05, w: 0.62, x: 0.5, y: 0.56, url: '[PLACEHOLDER: app url]' });
  k.cues.forEach((c, i) => {
    const f = FEATURES[i]; const last = i === k.cues.length - 1;
    k.headline(c.text, { at: cue(i, 0.05), out: last ? null : cueEnd(i, -0.25), y: 0.1, size: 72 });
    k.zoom(scr, cue(i) + per, { ...f.focus, dur: 2 * per });
    if (f.spot) k.spot(scr, { at: cue(i) + 3 * per, out: cueEnd(i, -0.1), ...f.spot });
    k.chip(f.chip[0], { at: cue(i) + 2 * per, out: cueEnd(i, -0.15), x: f.chip[1], y: f.chip[2] });
    if (i) k.flash(cue(i), { color: '#dbe6ff', dur: 0.2 });
  });
}
