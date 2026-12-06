// Kitchen display (confirmed / preparing / ready), counter POS with change, one flow.
import { ui } from './ui.js';
export default async function (k) {
  const { cue, word } = k; const D = k.duration;
  const t1 = cue(1), t2 = word(1, 'takes payment'), t3 = cue(2);

  k.shot(0, t1, { bg: { name: 'kitchen' }, trans: 'iris', push: 0.04 }, () => {
    const c = k.char('chef', { x: 0.17, y: 0.97, scale: 1.28, mood: 'happy', face: 1 });
    k.device(ui.kitchen(), { kind: 'monitor', x: 0.6, y: 0.45, w: 1060, at: 0.25, size: 30 });
    k.sticker('Confirmed', { at: word(0, 'confirmed'), x: 0.42, y: 0.08, size: 38, bg: '#5ec8ff', rot: -3 });
    k.sticker('Preparing', { at: word(0, 'preparing'), x: 0.6, y: 0.08, size: 38, bg: '#ffd23f', rot: 2 });
    k.sticker('Ready', { at: word(0, 'ready'), x: 0.78, y: 0.08, size: 38, bg: '#7be08a', rot: -2 });
    c.cheer(word(0, 'ready'), 1.0); k.sfx(word(0, 'ready'), 'ding');
  });
  k.shot(t1, t2, { bg: { name: 'restaurant', counter: true }, trans: 'slide' }, () => {
    k.char('cashier', { x: 0.62, y: 0.97, scale: 1.28, mood: 'happy', face: -1, at: t1 + 0.1 });
    const d = k.char('diner2', { x: 0.3, y: 0.97, scale: 1.28, mood: 'happy', face: 1 });
    d.enter(t1 + 0.1, 'left', { dur: 1.0 });
    k.sticker('Counter', { at: t1 + 0.3, x: 0.5, y: 0.1, size: 46, icon: 'bellhop-bell' });
  });
  k.shot(t2, t3, { bg: { name: 'solid', color: '#7be08a', color2: '#69d27a' }, trans: 'cut' }, () => {
    k.device(ui.pos(), { kind: 'monitor', x: 0.52, y: 0.46, w: 900, at: t2, size: 32 });
    k.prop('dollar-banknote', { x: 0.12, y: 0.62, size: 170, at: t2 + 0.4, anim: 'slide', rot: -10 });
    k.sticker('Change: Tk 440', { at: word(1, 'change'), x: 0.86, y: 0.2, size: 42, bg: '#ffd23f', rot: 4 });
  });
  k.shot(t3, D, { bg: { name: 'solid', color: '#2563eb', color2: '#1d4ed8' }, trans: 'slide' }, () => {
    const steps = [['globe-with-meridians', 'website'], ['fork-and-knife-with-plate', 'tables'], ['cook', 'kitchen'], ['credit-card', 'counter']];
    steps.forEach(([p, w], i) => {
      const x = 0.17 + i * 0.22, at = word(2, w);
      k.prop(p, { x, y: 0.36, size: 170, at });
      if (i) k.arrow(at - 0.2, [x - 0.17, 0.36], [x - 0.06, 0.36], { color: '#fff', bend: 0.1 });
    });
    k.big('No more *paper*', { at: word(2, 'one flow'), y: 0.68, size: 100 });
  });
}
