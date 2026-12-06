// The law itself, shown with the two characters and their "light".
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'The 48'), t2 = cue(1), t3 = cue(2), t4 = word(2, 'and you rise'), t5 = word(2, 'Make them feel'), t6 = word(2, 'and you fall');

  k.shot(0, t1, { bg: { name: 'solid', color: '#ffd23f', color2: '#ffc51f', pattern: 'dots' }, trans: 'iris' }, () => {
    k.big('LAW *b:#1*', { at: 0.15, y: 0.45, size: 220, anim: 'slam' });
  });
  k.shot(t1, t2, { bg: { name: 'solid', color: '#7be08a', color2: '#69d27a' }, trans: 'slide' }, () => {
    k.prop('closed-book', { x: 0.3, y: 0.47, size: 400, at: t1 + 0.05, rot: -8 });
    k.card(`<div style="font-weight:700;font-size:64px;line-height:1.05">The 48 Laws<br>of Power</div><div style="margin-top:14px;font-size:40px;color:#6b5f86">Robert Greene · 1998</div>`, { at: t1 + 0.3, x: 0.66, y: 0.47, w: 720, rot: 2 });
  });
  k.shot(t2, t3, { bg: { name: 'solid', color: '#b18cff', color2: '#a07bf2' }, trans: 'cut' }, () => {
    k.big('Never *outshine*|the *master*', { at: t2 + 0.05, y: 0.45, size: 150, stagger: 0.16 });
    k.prop('crown', { x: 0.82, y: 0.2, size: 170, at: t2 + 0.7, rot: 14 });
  });
  // the master and you, side by side in the hall
  k.shot(t3, t5, { bg: { name: 'hall', throne: true }, trans: 'wipe', push: 0.04 }, () => {
    const king = k.char('king', { x: 0.36, y: 0.94, scale: 1.1, mood: 'neutral', face: 1 });
    const you = k.char('noble', { x: 0.66, y: 0.94, scale: 0.95, mood: 'happy', face: -1 });
    k.sticker('The master', { at: t3 + 0.1, x: 0.36, y: 0.18, size: 44, bg: '#ffd23f' }); k.sticker('You', { at: t3 + 0.3, x: 0.66, y: 0.3, size: 44, bg: '#5ec8ff' });
    const kg = king.glow(t3 + 0.2, { color: '#ffd23f', size: 520 });
    you.arms(t3 + 0.6, 'down', 'present'); you.tilt(t3 + 0.6, 6);
    kg.to(t4, 900, 0.8, 'out'); king.mood(t4, 'grin'); king.cheer(t4 + 0.1, 1.4); you.cheer(t4 + 0.3, 1.4);
    k.prop('chart-increasing', { x: 0.84, y: 0.36, size: 170, at: t4 + 0.2, screen: true });
    k.big('*g:Look good* together', { at: t4, y: 0.1, size: 80 });
  });
  // you outshine the master -> you fall
  k.shot(t5, D, { bg: { name: 'hall', throne: true }, trans: 'cut', push: 0.04 }, () => {
    const king = k.char('king', { x: 0.36, y: 0.94, scale: 1.1, mood: 'neutral' });
    const you = k.char('noble', { x: 0.66, y: 0.94, scale: 0.95, mood: 'grin', face: -1 });
    king.glow(t5, { color: '#ffd23f', size: 520, to: [[t5 + 0.4, 260]] });
    you.glow(t5 + 0.1, { color: '#fff3a0', size: 1100 }); you.cheer(t5 + 0.2, 1.2);
    king.mood(t5 + 0.6, 'angry'); king.scaleTo(t5 + 0.6, 0.9); king.shake(t5 + 0.7, 0.8);
    k.big('Make them feel *r:small*', { at: t5 + 0.1, y: 0.1, size: 80 });
    you.mood(t6, 'shock'); you.move(t6 + 0.1, { y: 1.9, dur: 0.7, ease: 'in' }); k.sfx(t6 + 0.1, 'whoosh');
    k.prop('chart-decreasing', { x: 0.84, y: 0.36, size: 170, at: t6, screen: true });
  });
}
