// Online ordering on the website, then table ordering by the waiter, straight to the kitchen.
import { ui } from './ui.js';
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = word(0, 'The menu'), t2 = cue(1), t3 = cue(2), t4 = word(2, 'adds'), t5 = word(2, 'and sends'), t6 = cue(3);

  k.shot(0, t1, { bg: { name: 'night' }, trans: 'slide' }, () => {
    const c = k.char('diner2', { x: 0.3, y: 0.95, scale: 1.41, mood: 'happy', face: 1, at: 0.1 });
    c.arms(0.4, 'down', 'present');
    k.device(ui.site(), { kind: 'phone', x: 0.66, y: 0.5, at: 0.35, rot: 3 });
  });
  k.shot(t1, t2, { bg: { name: 'solid', color: '#ffd23f', color2: '#ffc51f', pattern: 'dots' }, trans: 'cut' }, () => {
    k.device(ui.site(), { kind: 'phone', x: 0.3, y: 0.5, at: t1, rot: -3 });
    k.device(ui.menu(), { kind: 'phone', x: 0.7, y: 0.5, at: t1 + 0.4, rot: 3 });
    ['Menu', 'Photos', 'Hours'].forEach((w, i) => k.sticker(w, { at: word(0, ['menu', 'photos', 'opening'][i]), x: 0.5, y: 0.25 + i * 0.16, size: 40, rot: i % 2 ? 3 : -3, icon: ['scroll', 'framed-picture', 'alarm-clock'][i] }));
  });
  k.shot(t2, t3, { bg: { name: 'night' }, trans: 'cut', zoom: 1.1 }, () => {
    const c = k.char('diner2', { x: 0.28, y: 0.95, scale: 1.41, mood: 'happy', face: 1 });
    k.device(ui.cart(), { kind: 'phone', x: 0.64, y: 0.5, at: t2 + 0.05 });
    k.prop('check-mark-button', { x: 0.8, y: 0.25, size: 170, at: word(1, 'taps') });
    k.sticker('Order placed!', { at: word(1, 'taps') + 0.15, x: 0.64, y: 0.1, size: 44, bg: '#7be08a' });
    c.cheer(word(1, 'taps'), 1.2); k.sfx(word(1, 'taps'), 'ding', 0.8);
  });
  // waiter at table seven
  k.shot(t3, t4, { bg: { name: 'restaurant' }, trans: 'wipe' }, () => {
    k.char('diner', { x: 0.2, y: 0.97, scale: 1.15, mood: 'happy' }); k.char('woman', { x: 0.36, y: 0.97, scale: 1.15, mood: 'happy' });
    const w = k.char('waiter', { x: 0.7, y: 0.97, scale: 1.28, mood: 'happy', face: -1 });
    w.enter(t3 + 0.1, 'right', { dur: 1.2 });
    k.sticker('Table 7', { at: word(2, 'table'), x: 0.28, y: 0.2, size: 52, bg: '#ffd23f', icon: 'fork-and-knife-with-plate' });
  });
  k.shot(t4, t5, { bg: { name: 'solid', color: '#b18cff', color2: '#a07bf2' }, trans: 'cut' }, () => {
    k.device(ui.table(), { kind: 'tablet', x: 0.5, y: 0.5, w: 900, at: t4, size: 34 });
    k.prop('curry-rice', { x: 0.13, y: 0.3, size: 170, at: word(2, 'biryani') });
    k.prop('sparkles', { x: 0.88, y: 0.3, size: 140, at: word(2, 'raita') });
  });
  k.shot(t5, t6, { bg: { name: 'kitchen' }, trans: 'slide' }, () => {
    const c = k.char('chef', { x: 0.62, y: 0.97, scale: 1.41, mood: 'happy', face: -1 });
    k.sticker('New · Table 7', { at: t5 + 0.35, x: 0.5, y: 0.1, size: 46, icon: 'bellhop-bell', bg: '#7be08a' }); k.sfx(t5 + 0.35, 'ding');
    c.point(t5 + 0.6, 1.0, 'L'); c.mood(t5 + 0.6, 'grin');
  });
  k.shot(t6, D, { bg: { name: 'restaurant' }, zoom: 1.2, focus: [960, 640], trans: 'cut' }, () => {
    const d = k.char('diner', { x: 0.28, y: 0.97, scale: 1.28, mood: 'happy' }), w2 = k.char('woman', { x: 0.44, y: 0.97, scale: 1.28, mood: 'grin' });
    const w = k.char('waiter', { x: 0.7, y: 0.97, scale: 1.34, mood: 'happy', face: -1 });
    w.talk(t6 + 0.2, t6 + 2.0); w.arms(t6 + 0.3, 'down', 'present'); d.jump(t6 + 1.2, 30);
    k.big('Stays with the *guests*', { at: t6 + 0.2, y: 0.14, size: 80 });
  });
}
