// সমাধান: ভাতিজা রাফির বুদ্ধি, চালে সোলার প্যানেল, সন্ধ্যায় আলো, শেষ প্রশ্ন।
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'চাচা,'), t2 = cue(1), t3 = word(1, 'আর ব্যাটারি'), t4 = cue(2), t5 = cue(3);

  k.shot(0, t1, { bg: { name: 'shop' }, trans: 'iris', push: 0.04 }, () => {
    k.char('chacha', { x: 0.36, y: 1.0, scale: 1.3, mood: 'neutral', face: 1 });
    const r = k.char('rafi', { x: 0.66, y: 1.0, scale: 1.3, mood: 'happy', face: -1 }); r.enter(0.15, 'right', { dur: 1.2 });
    k.sticker('ভাতিজা রাফি', { at: 0.6, x: 0.66, y: 0.2, size: 46, bg: '#5ec8ff' });
  });
  k.shot(t1, t2, { bg: { name: 'village' }, trans: 'cut', zoom: 1.1, focus: [960, 560] }, () => {
    const r = k.char('rafi', { x: 0.4, y: 1.0, scale: 1.4, mood: 'grin', face: 1 }); r.point(t1 + 0.2, 0, 'R'); r.talk(t1, t2 - 0.2);
    k.prop('sun-with-face', { x: 0.83, y: 0.15, size: 240, at: t1 + 0.15 });
    k.rays(t1 + 0.1, { x: 0.83, y: 0.15, color: '#ffd23f', size: 900 });
    r.say(word(0, 'রোদটাই'), 'রোদটাই বিদ্যুৎ!', { size: 42 });
  });
  k.shot(t2, t3, { bg: { name: 'shop', solar: true }, trans: 'cut', zoom: 1.25, focus: [1020, 380] }, () => {
    k.sfx(t2 + 0.3, 'thud'); k.shake(t2 + 0.3, { amp: 10, dur: 0.3 });
    k.sticker('সোলার প্যানেল', { at: t2 + 0.3, x: 0.5, y: 0.1, size: 50, bg: '#ffd23f', icon: 'high-voltage' });
    k.prop('sparkles', { x: 0.82, y: 0.2, size: 140, at: t2 + 0.6 });
  });
  k.shot(t3, t4, { bg: { name: 'solid', color: '#7be08a', color2: '#69d27a', pattern: 'dots' }, trans: 'slide' }, () => {
    [['sun', 'রোদ'], ['battery', 'ব্যাটারি'], ['light-bulb', 'আলো']].forEach(([p, l], i) => {
      const x = 0.2 + i * 0.3, at = t3 + 0.1 + i * 0.45;
      k.prop(p, { x, y: 0.42, size: 220, at }); k.sticker(l, { at: at + 0.1, x, y: 0.68, size: 46, rot: 0 });
      if (i) k.arrow(at - 0.2, [x - 0.22, 0.42], [x - 0.08, 0.42], { color: '#2a2140', bend: 0.1 });
    });
  });
  k.shot(t4, t5, { bg: { name: 'shop', solar: true, night: true }, trans: 'cut', push: 0.05 }, () => {
    const c = k.char('chacha', { x: 0.5, y: 1.0, scale: 1.3, mood: 'grin' }); c.cheer(word(2, 'ফ্রিজ'), 1.4);
    const a = k.char('apa', { x: 0.24, y: 1.0, scale: 1.2, mood: 'happy', face: 1 }); a.enter(t4 + 0.2, 'left', { dur: 1.0 });
    const b = k.char('boy', { x: 0.78, y: 1.0, scale: 1.0, mood: 'grin', face: -1 }); b.enter(t4 + 0.5, 'right', { dur: 1.0 });
    k.sticker('বিক্রি বাড়ছে', { at: word(2, 'বিক্রি'), x: 0.8, y: 0.3, size: 50, bg: '#7be08a', icon: 'chart-increasing' });
  });
  k.shot(t5, D, { bg: { name: 'village', time: 'dusk' }, trans: 'zoom', push: 0.08 }, () => {
    k.char('chacha', { x: 0.36, y: 1.0, scale: 1.25, mood: 'happy', face: 1 });
    const r = k.char('rafi', { x: 0.58, y: 1.0, scale: 1.25, mood: 'happy', face: 1 }); r.point(t5 + 0.6, 0, 'R');
    k.big('রোদ প্রতিদিন আসে।|*কাজে লাগাচ্ছি তো?*', { at: word(3, 'প্রশ্ন'), y: 0.2, size: 96 });
  });
}
