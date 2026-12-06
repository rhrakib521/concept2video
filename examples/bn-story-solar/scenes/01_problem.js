// সমস্যা: রহিম চাচার দোকান, লোডশেডিং, নষ্ট মাল, মাসের ক্ষতির হিসাব।
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'রহিম'), t2 = cue(1), t3 = word(1, 'ফ্রিজ'), t4 = word(1, 'ক্রেতারা'), t5 = cue(2);

  k.shot(0, t1, { bg: { name: 'village' }, push: 0.07 }, () => {
    k.sticker('নরসিংদী', { at: 0.2, y: 0.12, icon: 'round-pushpin', size: 50 });
  });
  k.shot(t1, t2, { bg: { name: 'shop' }, zoom: 1.15, focus: [960, 600], trans: 'pop' }, () => {
    const c = k.char('chacha', { x: 0.5, y: 1.0, scale: 1.45, mood: 'happy', at: t1 + 0.05 });
    c.wave(t1 + 0.4, 1.4);
    k.sticker('রহিম চাচা', { at: t1 + 0.3, x: 0.24, y: 0.62, size: 50, bg: '#ffd23f' });
  });
  k.shot(t2, t3, { bg: { name: 'shop', dark: true }, zoom: 1.15, focus: [960, 600], trans: 'cut' }, () => {
    k.flash(t2, { color: '#000', peak: 0.7, dur: 0.4 });
    const c = k.char('chacha', { x: 0.5, y: 1.0, scale: 1.45, mood: 'shock' }); c.arms(t2 + 0.15, 'up'); c.jump(t2 + 0.1, 30);
    k.big('লোডশেডিং!', { at: t2 + 0.2, y: 0.2, size: 120, anim: 'slam' });
  });
  k.shot(t3, t4, { bg: { name: 'shop', dark: true }, zoom: 1.9, focus: [1555, 700], trans: 'cut' }, () => {
    k.prop('soft-ice-cream', { x: 0.5, y: 0.45, size: 260, at: t3 + 0.05, screen: true });
    [0, 1, 2].forEach(i => k.prop('droplet', { x: 0.42 + i * 0.08, y: 0.72, size: 90, at: word(1, 'গলে') + i * 0.15, anim: 'drop', screen: true }));
    k.sticker('ফ্রিজ বন্ধ', { at: t3 + 0.2, x: 0.5, y: 0.12, size: 50, bg: '#ff5d5d', color: '#fff' });
  });
  k.shot(t4, t5, { bg: { name: 'shop', dark: true }, trans: 'cut', push: 0.05 }, () => {
    const c = k.char('chacha', { x: 0.62, y: 1.0, scale: 1.3, mood: 'sad', face: -1 }); c.tilt(t4 + 0.3, -6);
    const a = k.char('apa', { x: 0.34, y: 1.0, scale: 1.3, mood: 'worried', face: 1 }); a.exit(t4 + 0.4, 'left', { dur: 1.4 });
  });
  k.shot(t5, D, { bg: { name: 'board' }, trans: 'slide' }, () => {
    k.ledger('মাসের হিসাব', [['আইসক্রিম ও দুধ নষ্ট', '১,৮০০ টাকা', 'bad'], ['ফিরে যাওয়া ক্রেতা', '১,২০০ টাকা', 'bad'], ['মোট ক্ষতি', '≈ ৩,০০০ টাকা', 'bad']], { at: t5 + 0.1, x: 0.4, y: 0.47, w: 860, stagger: 0.55 });
    const c = k.char('chacha', { x: 0.83, y: 0.98, scale: 1.2, mood: 'worried', face: -1 }); c.shake(word(2, 'নষ্ট'), 0.6);
  });
}
