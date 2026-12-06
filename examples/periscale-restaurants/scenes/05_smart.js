// Sold out everywhere, guest profiles, AI assistant in one inbox.
import { ui } from './ui.js';
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'Tap'), t2 = word(0, 'and it disappears'), t3 = cue(1), t4 = word(1, 'Every visit'), t5 = cue(2), t6 = word(2, 'the AI');

  k.shot(0, t1, { bg: { name: 'kitchen' }, zoom: 1.3, focus: [960, 600], trans: 'cut' }, () => {
    const c = k.char('chef', { x: 0.42, y: 0.97, scale: 1.47, mood: 'shock', face: 1 }); c.arms(0.3, 'out');
    k.prop('poultry-leg', { x: 0.7, y: 0.42, size: 200, at: 0.2 });
    k.prop('cross-mark', { x: 0.7, y: 0.42, size: 120, at: 0.8 });
  });
  k.shot(t1, t2, { bg: { name: 'solid', color: '#ff7eb6', color2: '#f36aa6' }, trans: 'cut' }, () => {
    k.device(ui.soldout(), { kind: 'tablet', x: 0.5, y: 0.5, w: 880, at: t1, size: 34 });
    k.stamp('SOLD OUT', { at: word(0, 'sold out') + 0.3, x: 0.78, y: 0.22, size: 80, rot: 10 });
  });
  k.shot(t2, t3, { bg: { name: 'solid', color: '#eaf2ff', color2: '#dbe8ff', pattern: 'dots' }, trans: 'slide' }, () => {
    [['globe-with-meridians', 'Website'], ['mobile-phone', 'Phone menu'], ['bellhop-bell', 'Counter']].forEach(([p, l], i) => {
      const x = 0.22 + i * 0.28; k.prop(p, { x, y: 0.42, size: 170, at: t2 + 0.1 + i * 0.2 });
      k.prop('check-mark-button', { x: x + 0.06, y: 0.33, size: 80, at: t2 + 0.4 + i * 0.2 });
      k.sticker(l, { at: t2 + 0.2 + i * 0.2, x, y: 0.64, size: 38, rot: 0 });
    });
    k.big('Updated *b:everywhere*', { at: t2 + 0.2, y: 0.14, size: 80, color: '#fff' });
  });
  k.shot(t3, t4, { bg: { name: 'restaurant' }, trans: 'wipe' }, () => {
    const g = k.char('diner', { x: 0.36, y: 0.97, scale: 1.34, mood: 'happy', face: 1 }); g.enter(t3 + 0.05, 'left', { dur: 1.0 });
    const w = k.char('waiter', { x: 0.68, y: 0.97, scale: 1.34, mood: 'grin', face: -1 });
    w.say(t3 + 0.9, 'Welcome back, Arif!', { size: 38 }); w.wave(t3 + 0.9, 1.4, 'L');
  });
  k.shot(t4, t5, { bg: { name: 'solid', color: '#ffd23f', color2: '#ffc51f' }, trans: 'cut' }, () => {
    k.device(ui.guest(), { kind: 'tablet', x: 0.5, y: 0.5, w: 860, at: t4, size: 34 });
    k.prop('red-heart', { x: 0.14, y: 0.3, size: 150, at: word(1, 'favourite') });
    k.prop('receipt', { x: 0.86, y: 0.66, size: 150, at: word(1, 'past orders') });
  });
  k.shot(t5, t6, { bg: { name: 'solid', color: '#b18cff', color2: '#a07bf2' }, trans: 'slide' }, () => {
    const c = k.char('diner2', { x: 0.5, y: 1.0, scale: 1.41, mood: 'worried' });
    k.sticker('Is the roast available?', { at: t5 + 0.2, x: 0.27, y: 0.22, size: 36, icon: 'speech-balloon', rot: -4 });
    k.sticker('Open till 11?', { at: t5 + 0.6, x: 0.76, y: 0.3, size: 36, icon: 'speech-balloon', rot: 4 });
    k.sticker('Any vegan dishes?', { at: t5 + 1.0, x: 0.3, y: 0.46, size: 36, icon: 'speech-balloon', rot: 2 });
  });
  k.shot(t6, D, { bg: { name: 'solid', color: '#5ec8ff', color2: '#4bb6ee', pattern: 'dots' }, trans: 'cut' }, () => {
    k.device(ui.inbox(), { kind: 'phone', x: 0.62, y: 0.5, w: 430, at: t6, size: 30 });
    k.prop('robot', { x: 0.24, y: 0.42, size: 230, at: t6 + 0.2 });
    k.prop('sparkles', { x: 0.33, y: 0.25, size: 110, at: t6 + 0.5 });
    k.sticker('One inbox', { at: word(2, 'one inbox'), x: 0.24, y: 0.72, size: 48, bg: '#ffd23f', icon: 'envelope' });
  });
}
