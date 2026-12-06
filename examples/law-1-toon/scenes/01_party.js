// The party at Vaux-le-Vicomte -> the king's jealousy -> arrest -> prison. One new shot every 2–4 s.
export default async function (k) {
  const { cue, word, D } = { ...k, D: k.duration };
  const t1 = word(0, 'A man'), t2 = cue(1), t3 = word(1, 'fountains'), t4 = word(1, 'a brand'), t5 = word(1, 'and the guest'), t6 = cue(2), t7 = word(2, 'the host'), t8 = cue(3);

  // 1. establishing: the château at dusk, fireworks
  k.shot(0, t1, { bg: { name: 'palace' }, push: 0.08 }, () => {
    k.fireworks(0.5, { x: 0.25, y: 0.22, color: '#ffd23f' });
    k.fireworks(1.1, { x: 0.74, y: 0.18, color: '#ff7eb6' });
    k.fireworks(1.7, { x: 0.52, y: 0.12, color: '#5ec8ff' });
    k.sticker('17 August 1661', { at: 0.25, x: 0.5, y: 0.1, icon: 'spiral-calendar', size: 44 });
  });
  // 2. the host, proud, in front of his palace
  k.shot(t1, t2, { bg: { name: 'palace' }, zoom: 1.35, focus: [960, 640], trans: 'pop' }, () => {
    const host = k.char('noble', { x: 0.5, y: 0.98, scale: 1.25, mood: 'grin', at: t1 + 0.1 });
    host.glow(t1 + 0.2, { color: '#ffd23f', size: 760 }); host.cheer(t1 + 0.6, 1.8);
    k.fireworks(t1 + 0.5, { x: 0.2, y: 0.18, color: '#7be08a' }); k.fireworks(t1 + 1.3, { x: 0.8, y: 0.2, color: '#ff9f43' });
    k.big('The *most spectacular*|party in France', { at: t1 + 0.5, y: 0.2, size: 92 });
  });
  // 3–5. quick list cuts, one per item
  k.shot(t2, t3, { bg: { name: 'solid', color: '#5a3f98', color2: '#4c3486' }, trans: 'slide' }, () => {
    k.fireworks(t2 + 0.05, { x: 0.5, y: 0.38, color: '#ffd23f', r: 380, width: 12 }); k.fireworks(t2 + 0.45, { x: 0.24, y: 0.3, color: '#ff7eb6' }); k.fireworks(t2 + 0.8, { x: 0.77, y: 0.32, color: '#5ec8ff' });
    k.prop('sparkles', { x: 0.5, y: 0.4, size: 220, at: t2 + 0.3 });
    k.big('Fireworks', { at: t2 + 0.15, y: 0.82, size: 110, anim: 'slam' });
  });
  k.shot(t3, t4, { bg: { name: 'solid', color: '#5ec8ff', color2: '#4bb6ee', pattern: 'dots' }, trans: 'slide' }, () => {
    k.prop('fountain', { x: 0.5, y: 0.45, size: 430, at: t3 + 0.05 });
    k.big('Fountains', { at: t3 + 0.1, y: 0.82, size: 110, anim: 'slam' });
  });
  k.shot(t4, t5, { bg: { name: 'solid', color: '#ff7eb6', color2: '#f36aa6' }, trans: 'slide' }, () => {
    k.prop('performing-arts', { x: 0.5, y: 0.43, size: 420, at: t4 + 0.05 });
    k.sticker('A new play by Molière', { at: t4 + 0.25, y: 0.82, size: 56, rot: -2 });
  });
  // 6. the king arrives in the great hall; guests cheer
  k.shot(t5, t6, { bg: { name: 'hall' }, trans: 'iris', push: 0.05 }, () => {
    const g1 = k.char('guest', { x: 0.14, y: 0.95, scale: 0.95, mood: 'happy', at: t5 }), g2 = k.char('woman', { x: 0.86, y: 0.95, scale: 0.95, mood: 'happy', at: t5 });
    const host = k.char('noble', { x: 0.72, y: 0.93, scale: 1.0, mood: 'grin', at: t5, face: -1 });
    const king = k.char('king', { x: 0.42, y: 0.93, scale: 1.12, mood: 'happy' });
    king.enter(t5 + 0.15, 'left', { dur: 1.6 }); king.wave(t5 + 1.7, 1.4, 'L');
    g1.cheer(t5 + 1.0, 1.6); g2.cheer(t5 + 1.2, 1.6); host.arms(t5 + 1.5, 'present', 'down');
    k.sticker('King Louis XIV', { at: t5 + 0.9, x: 0.42, y: 0.16, icon: 'crown', size: 50, bg: '#ffd23f' });
    k.confetti(t5 + 1.6); k.sfx(t5 + 1.0, 'crowd', 0.8);
  });
  // 7. but the king's face changes
  k.shot(t6, t7, { bg: { name: 'hall' }, zoom: 2.0, focus: [960, 690], push: 0.1, trans: 'cut' }, () => {
    const king = k.char('king', { x: 0.5, y: 0.98, scale: 1.25, mood: 'happy' });
    king.mood(t6 + 0.5, 'angry'); king.look(t6 + 0.5, 1); king.shake(t6 + 0.6, 0.5);
    k.prop('anger-symbol', { x: 0.62, y: 0.2, size: 150, at: t6 + 0.7, screen: true });
    k.sticker('3 weeks later…', { at: t6 + 0.1, x: 0.5, y: 0.1, icon: 'hourglass-done', size: 48 });
  });
  // 8. arrested
  k.shot(t7, t8, { bg: { name: 'solid', color: '#ff5d5d', color2: '#ee4b4b' }, trans: 'cut' }, () => {
    const host = k.char('noble', { x: 0.36, y: 0.97, scale: 1.25, mood: 'shock' });
    host.arms(t7, 'up'); host.jump(t7 + 0.05, 40);
    const guard = k.char('guard', { x: 0.7, y: 0.97, scale: 1.25, mood: 'angry', face: -1 });
    guard.enter(t7, 'right', { dur: 0.9 }); guard.point(t7 + 0.9, 0, 'L');
    k.stamp('ARRESTED', { at: t7 + 0.55, y: 0.24, size: 150, rot: -8 });
  });
  // 9. prison, years pass
  k.shot(t8, D, { bg: { name: 'prison' }, trans: 'zoom', push: 0.07, zoom: 1.2, focus: [960, 600] }, () => {
    const host = k.char('noble', { x: 0.5, y: 0.93, scale: 1.15, mood: 'sad' });
    host.tilt(t8 + 0.4, -8); host.look(t8, -1);
    k.prop('locked', { x: 0.25, y: 0.5, size: 200, at: t8 + 0.3, screen: true });
    k.big('Never free *r:again*', { at: t8 + 0.4, x: 0.74, y: 0.5, size: 96, rot: -3 });
  });
}
