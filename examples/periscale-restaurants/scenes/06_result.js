// Results, Rafi enjoys Friday night, brand end card.
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'Fewer'), t2 = word(0, 'And much'), t3 = cue(1), t4 = cue(2);

  k.shot(0, t1, { bg: { name: 'solid', color: '#7be08a', color2: '#69d27a' }, trans: 'iris' }, () => {
    k.prop('stopwatch', { x: 0.5, y: 0.38, size: 260, at: 0.1 }); k.big('Faster *tables*', { at: 0.2, y: 0.74, size: 110, anim: 'slam' });
  });
  k.shot(t1, t2, { bg: { name: 'solid', color: '#5ec8ff', color2: '#4bb6ee' }, trans: 'cut' }, () => {
    k.prop('check-mark-button', { x: 0.5, y: 0.38, size: 250, at: t1 + 0.05 }); k.big('Fewer *mistakes*', { at: t1 + 0.1, y: 0.74, size: 110, anim: 'slam' });
  });
  k.shot(t2, t3, { bg: { name: 'restaurant' }, trans: 'cut', zoom: 1.1 }, () => {
    [['diner', 0.2], ['diner2', 0.4], ['woman', 0.6], ['worker', 0.8]].forEach(([c, x], i) => { const p = k.char(c, { x, y: 0.97, scale: 1.22, mood: 'grin', face: x < 0.5 ? 1 : -1 }); p.cheer(t2 + 0.2 + i * 0.1, 1.4); });
    k.confetti(t2 + 0.2); k.big('*Happier* guests', { at: t2 + 0.2, y: 0.14, size: 96 });
  });
  k.shot(t3, t4, { bg: { name: 'restaurant' }, zoom: 1.35, focus: [960, 640], trans: 'slide' }, () => {
    const r = k.char('owner', { x: 0.5, y: 0.97, scale: 1.54, mood: 'grin' });
    r.glow(t3 + 0.3, { color: '#ffd23f', size: 700 });
    k.prop('hot-beverage', { x: 0.66, y: 0.74, size: 120, at: t3 + 0.6 });
    r.arms(t3 + 0.6, 'down', 'present'); r.tilt(word(1, 'enjoy'), 6);
    k.sticker('Friday night, sorted ✓', { at: word(1, 'enjoy'), x: 0.5, y: 0.12, size: 48, bg: '#7be08a' });
  });
  k.shot(t4, D, { bg: { name: 'solid', color: '#2563eb', color2: '#1d4ed8' }, trans: 'zoom' }, () => {
    k.big('Periscale', { at: t4 + 0.1, y: 0.36, size: 200, anim: 'slam' });
    k.sticker('for Restaurants', { at: t4 + 0.5, y: 0.55, size: 58, bg: '#ffd23f' });
    k.big('One connected system for everything|behind your restaurant', { at: word(2, 'one connected'), y: 0.76, size: 48, stagger: 0.05 });
  });
}
