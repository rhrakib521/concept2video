// Friday night chaos: orders from everywhere, paper tickets, wrong order, long wait, five tools.
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, "Rafi's"), t2 = cue(1), t3 = cue(2), t4 = word(2, 'A wrong'), t5 = word(2, 'and a hungry'), t6 = cue(3), t7 = cue(4);

  k.shot(0, t1, { bg: { name: 'restaurant' }, push: 0.06 }, () => {
    [['diner', 0.18], ['diner2', 0.34], ['woman', 0.66], ['worker', 0.82]].forEach(([c, x], i) => k.char(c, { x, y: 0.97, scale: 1.09, mood: 'happy', at: 0.1 + i * 0.12, face: x < 0.5 ? 1 : -1 }));
    k.sticker('Friday · 8:30 PM', { at: 0.2, y: 0.1, icon: 'alarm-clock', size: 46 });
  });
  k.shot(t1, t2, { bg: { name: 'restaurant' }, zoom: 1.5, focus: [960, 640], trans: 'pop' }, () => {
    const r = k.char('owner', { x: 0.5, y: 0.97, scale: 1.54, mood: 'happy', at: t1 + 0.05 });
    r.wave(t1 + 0.3, 1.0);
    k.sticker('Rafi · owner', { at: t1 + 0.2, x: 0.5, y: 0.12, size: 46, bg: '#ffd23f' });
  });
  // orders from everywhere
  k.shot(t2, t3, { bg: { name: 'solid', color: '#ff9f43', color2: '#f59230' }, trans: 'slide', push: 0.05 }, (S) => {
    const r = k.char('owner', { x: 0.5, y: 1.02, scale: 1.6, mood: 'worried' });
    r.look(word(1, 'website'), -1).look(word(1, 'phone'), 1).look(word(1, 'counter'), -1).look(word(1, 'three'), 0);
    k.prop('globe-with-meridians', { x: 0.2, y: 0.3, size: 190, at: word(1, 'website') });
    k.prop('telephone-receiver', { x: 0.8, y: 0.3, size: 190, at: word(1, 'phone') });
    k.prop('bellhop-bell', { x: 0.18, y: 0.7, size: 180, at: word(1, 'counter') });
    [0, 1, 2].forEach(i => k.prop('speech-balloon', { x: 0.74 + i * 0.07, y: 0.62 + (i % 2) * 0.1, size: 140, at: word(1, 'three') + i * 0.15 }));
    r.mood(word(1, 'three'), 'shock'); r.shake(word(1, 'three') + 0.2, 0.6);
    k.cam(word(1, 'three'), { zoom: 1.12, y: 600, dur: 0.6 });
  });
  // paper tickets
  k.shot(t3, t4, { bg: { name: 'kitchen' }, trans: 'cut', push: 0.06 }, () => {
    const c = k.char('chef', { x: 0.5, y: 0.97, scale: 1.41, mood: 'shock' }); c.arms(t3 + 0.2, 'up');
    for (let i = 0; i < 7; i++) k.prop('page-facing-up', { x: 0.12 + i * 0.13, y: 0.3 + (i % 3) * 0.14, size: 120, at: t3 + 0.1 + i * 0.12, anim: 'drop', rot: (i % 2 ? 14 : -12) });
    k.big('Paper *r:everywhere*', { at: t3 + 0.2, y: 0.42, x: 0.5, size: 96 });
  });
  // wrong order
  k.shot(t4, t5, { bg: { name: 'restaurant' }, zoom: 1.25, focus: [960, 620], trans: 'cut' }, () => {
    const d = k.char('diner', { x: 0.35, y: 0.97, scale: 1.41, mood: 'neutral', face: 1 });
    const w = k.char('waiter', { x: 0.66, y: 0.97, scale: 1.41, mood: 'happy', face: -1 });
    k.prop('hamburger', { x: 0.55, y: 0.52, size: 150, at: t4 + 0.15, anim: 'slide' });
    d.mood(t4 + 0.6, 'angry'); w.mood(t4 + 0.8, 'worried');
    k.prop('cross-mark', { x: 0.55, y: 0.52, size: 210, at: t4 + 0.8 });
    d.say(t4 + 0.6, 'I ordered biryani!', { size: 38 });
  });
  // long wait
  k.shot(t5, t6, { bg: { name: 'restaurant' }, zoom: 1.3, focus: [700, 640], trans: 'cut' }, () => {
    const d = k.char('diner2', { x: 0.36, y: 0.97, scale: 1.47, mood: 'sad', face: 1 }); d.tilt(t5 + 0.3, -8);
    k.prop('stopwatch', { x: 0.72, y: 0.42, size: 230, at: t5 + 0.1 });
    k.stamp('40 MIN', { at: word(2, 'forty'), x: 0.72, y: 0.72, size: 110, rot: -8 });
  });
  // five tools, none connected
  k.shot(t6, t7, { bg: { name: 'solid', color: '#ff5d5d', color2: '#ee4b4b' }, trans: 'slide' }, () => {
    const r = k.char('owner', { x: 0.5, y: 0.98, scale: 1.41, mood: 'worried' });
    r.walk(t6 + 0.3, 0.3, 0.8).walk(t6 + 1.2, 0.7, 0.9).walk(t6 + 2.2, 0.5, 0.6);
    ['laptop', 'mobile-phone', 'memo', 'telephone-receiver', 'receipt'].forEach((p, i) => k.prop(p, { x: 0.12 + i * 0.19, y: 0.24, size: 140, at: t6 + 0.15 + i * 0.12 }));
    k.big('None of them *talk*', { at: word(3, 'none'), y: 0.48, size: 86 });
    r.mood(word(3, 'none'), 'sad');
  });
  k.shot(t7, D, { bg: { name: 'restaurant' }, zoom: 2.0, focus: [960, 700], trans: 'cut', push: 0.08 }, () => {
    const r = k.char('owner', { x: 0.5, y: 0.97, scale: 1.6, mood: 'sad' }); r.tilt(t7 + 0.1, 6);
    k.big('Sound *familiar*?', { at: t7 + 0.05, y: 0.2, size: 110, anim: 'slam' });
  });
}
