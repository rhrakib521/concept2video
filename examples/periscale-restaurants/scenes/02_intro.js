// "Now picture the same night" -> Periscale for Restaurants -> one connected flow.
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'with'), t2 = cue(1);
  k.shot(0, t1, { bg: { name: 'solid', color: '#5ec8ff', color2: '#4bb6ee' }, trans: 'iris' }, () => {
    k.big('Same night.|*b:New* way.', { at: 0.3, y: 0.45, size: 130, color: '#fff' });
    k.prop('sparkles', { x: 0.8, y: 0.22, size: 150, at: 0.9 });
  });
  k.shot(t1, t2, { bg: { name: 'solid', color: '#2563eb', color2: '#1d4ed8' }, trans: 'zoom' }, () => {
    k.flash(t1, { color: '#fff', peak: 0.6 });
    k.big('Periscale', { at: t1 + 0.1, y: 0.42, size: 190, anim: 'slam' });
    k.sticker('for Restaurants', { at: t1 + 0.5, y: 0.62, size: 56, bg: '#ffd23f' });
    k.confetti(t1 + 0.3, { n: 60 });
  });
  k.shot(t2, D, { bg: { name: 'solid', color: '#eaf2ff', color2: '#dbe8ff', pattern: 'dots' }, trans: 'slide' }, () => {
    const steps = [['globe-with-meridians', 'Click'], ['fork-and-knife-with-plate', 'Table'], ['cook', 'Kitchen'], ['curry-rice', 'Plate']];
    steps.forEach(([p, l], i) => {
      const x = 0.17 + i * 0.22, at = t2 + 0.2 + i * 0.55;
      k.prop(p, { x, y: 0.44, size: 190, at });
      k.sticker(l, { at: at + 0.1, x, y: 0.66, size: 40, rot: 0 });
      if (i) k.arrow(at - 0.25, [x - 0.17, 0.44], [x - 0.06, 0.44], { color: '#2563eb', bend: 0.1 });
    });
    k.big('One *b:connected* system', { at: t2 + 0.3, y: 0.15, size: 80, color: '#fff' });
  });
}
