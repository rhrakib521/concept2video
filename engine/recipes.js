// recipes.js — declarative storyboard interpreter for the toon engine.
// A scene module is two lines:  import { run } from '/engine/recipes.js';  export default async k => run(k, await (await fetch(new URL('./01.json', import.meta.url))).json());
// The JSON ("storyboard") lists one beat per narration line:  { line, recipe, ...recipe options }.  `engine/director.py` writes these;
// they are plain JSON, so a human or Claude can edit any beat.  Recipes:
//   slam     big kinetic headline on a patterned colour shot       { text, props:[a,b], pattern, palette, cta }
//   scene    characters in a place                                  { who:[ids], mood, sticker, props, say, bg:{name,...} }
//   closeup  one big object with a label                            { props:[main,...satellites], sticker }
//   quote    one character speaks in a large bubble                 { who:[id], say, mood }
//   crowd    several people arrive                                   { who:[ids], sticker }
//   ledger   chalkboard hisab card                                   { title, rows:[[label,value,'good'|'bad']], who }
//   flow     objects joined by arrows (a process / system)          { items:[[prop,label],...], title }
//   compare  split screen before/after                              { title, left:{prop,label,color}, right:{prop,label,color}, vs }
//   phone    a phone screen mock-up                                  { ui:{title, rows:[[label,value]]}, props, sticker }
//   chart    bars                                                    { title, bars:[[label,value,color]] }
//   timeline milestones along a line (years)                        { title, items:[[label, year, prop]], hold:index }
//   triad    three parties + a contract in the middle               { parties:[[prop,label],[prop,label],[prop,label]], center:'@contract', stamp }
//   any beat may add  source: 'উৎস: …'  (a small source tag at the top; Rakib's real-data rule)
//   (props starting with @ are drawn by the engine: @panel @meter @contract @inverter)
// Common beat keys: trans (cut|pop|slide|iris|zoom|wipe), bg, sfx, second (a beat used for the 2nd half of a long line).
const PAL2 = [['#ffd23f', '#ffb703'], ['#5ec8ff', '#3aa8e8'], ['#7be08a', '#69d27a'], ['#ff9ecb', '#ff7eb6'], ['#c9a7ff', '#a07bff'], ['#ff9f43', '#fb8500'], ['#ff7a7a', '#e63946']];
const PATTERNS = ['rays', 'dots', 'grid'];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const xs = (n, lo = 0.2, hi = 0.8) => n === 1 ? [0.5] : Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));

export async function run(k, sb) {
  const D = k.duration, cast = sb.cast || {}, seed = sb.seed || 1, pool = sb.trans || ['cut', 'pop', 'slide', 'iris', 'zoom'];
  const person = id => (typeof id === 'string' ? (cast[id] || id) : id);
  const beats = sb.beats.slice().sort((a, b) => a.line - b.line);
  beats.forEach((b, i) => { b.t0 = b.line === 0 ? 0 : k.cue(b.line); b.t1 = i + 1 < beats.length ? (beats[i + 1].line === 0 ? 0 : k.cue(beats[i + 1].line)) : D; });
  const solid = (r, b) => { const [c1, c2] = (b.palette != null ? PAL2[b.palette % PAL2.length] : PAL2[Math.floor(r() * PAL2.length)]); return { name: 'solid', color: c1, color2: c2, pattern: b.pattern || PATTERNS[Math.floor(r() * 3)] }; };
  const world = b => ({ ...(sb.world || { name: 'village' }), ...(b.bg || {}) });
  const label = (t, at, y, size = 48, bg = '#ffd23f', x = 0.5, icon = null) => k.sticker(t, { at, x, y, size, bg, icon });

  const R = {
    slam(b, t0, r) {
      const pats = solid(r, b);
      return [pats, () => {
        const [p1, p2] = b.props || [];
        if (p1) k.prop(p1, { x: 0.14, y: 0.22, size: 240, at: t0 + 0.15, rot: -8 }); if (p2) k.prop(p2, { x: 0.86, y: 0.22, size: 240, at: t0 + 0.35, rot: 8 });
        if (pats.pattern === 'rays') k.rays(t0 + 0.1, { x: 0.5, y: 0.45, color: '#ffffffaa', size: 1500 });
        k.big(b.text, { at: t0 + 0.3, y: b.y ?? 0.5, size: b.size || (b.text.replace(/[*|]/g, '').length > 24 ? 92 : 112), anim: b.anim || sb.bigAnim || 'slam' });
        k.sfx(t0 + 0.3, b.sfx || 'boom'); if (b.cta) k.confetti(t0 + 0.8); if (b.fireworks) k.fireworks(t0 + 0.9, { x: 0.5, y: 0.2 });
      }];
    },
    scene(b, t0, r) {
      const side = [0.3, 0.5, 0.68][Math.floor(r() * 3)], zm = r() < 0.4 ? 1.12 : 1;
      return [world(b), () => {
        const who = (b.who || ['main']).slice(0, 3), px = who.length === 1 ? [side] : xs(who.length, 0.32, 0.68), moods = [].concat(b.mood || 'neutral'), left = side < 0.5;
        who.forEach((id, i) => { const c = k.char(person(id), { x: px[i], y: 1.0, scale: who.length === 1 ? 1.4 : 1.25, mood: moods[i % moods.length], face: i === 0 ? (left ? 1 : -1) : (left ? -1 : 1), at: t0 + 0.05 + i * 0.25 }); if (b.say && i === 0) c.say(t0 + 0.5, b.say, { size: 44 }); if (i && b.enter !== false) c.enter(t0 + 0.2 + i * 0.3, i % 2 ? 'right' : 'left', { dur: 0.9 }); });
        (b.props || []).slice(0, 3).forEach((p, i) => k.prop(p, { x: who.length === 1 ? (left ? 0.74 + i * 0.1 : 0.26 - i * 0.1) : 0.5, y: 0.3 + i * 0.18, size: 170, at: t0 + 0.4 + i * 0.25 }));
        if (b.sticker) label(b.sticker, t0 + 0.3, 0.12, 50, b.color || '#ffd23f', who.length === 1 ? (left ? 0.7 : 0.3) : 0.5);
      }, { zoom: zm, focus: [960 + (side - 0.5) * 600, 640] }];
    },
    closeup(b, t0, r) {
      const [main, ...sat] = b.props || ['sparkles'];
      return [solid(r, b), () => {
        k.prop(main, { x: 0.5, y: 0.42, size: 330, at: t0 + 0.1 });
        sat.slice(0, 4).forEach((p, i) => k.prop(p, { x: [0.16, 0.84, 0.2, 0.8][i], y: [0.25, 0.25, 0.7, 0.7][i], size: 130, at: t0 + 0.4 + i * 0.2 }));
        if (b.sticker) label(b.sticker, t0 + 0.3, 0.82, 56, '#fff');
      }];
    },
    quote(b, t0, r) {
      return [world(b), () => {
        const c = k.char(person((b.who || ['main'])[0]), { x: 0.5, y: 1.0, scale: 1.55, mood: b.mood || 'happy', at: t0 + 0.05 }); c.say(t0 + 0.4, b.say, { size: 52 }); c.talk(t0 + 0.4, t0 + 2);
        if (b.props) b.props.slice(0, 2).forEach((p, i) => k.prop(p, { x: 0.15 + i * 0.7, y: 0.3, size: 170, at: t0 + 0.5 + i * 0.2 }));
      }];
    },
    crowd(b, t0, r) {
      return [world(b), () => {
        const who = (b.who || ['main', 'friend', 'kid', 'elder']).slice(0, 5), px = xs(who.length, 0.14, 0.86);
        who.forEach((id, i) => { const c = k.char(person(id), { x: px[i], y: 1.0, scale: 1.05 + (i % 2) * 0.12, mood: i % 2 ? 'happy' : 'grin', face: px[i] < 0.5 ? 1 : -1, at: t0 + 0.05 }); c.enter(t0 + 0.1 + i * 0.22, px[i] < 0.5 ? 'left' : 'right', { dur: 0.9 }); });
        if (b.sticker) label(b.sticker, t0 + 0.5, 0.12, 56, b.color || '#7be08a', 0.5, b.icon || null);
      }];
    },
    ledger(b, t0, r) {
      return [{ name: 'board' }, () => {
        k.ledger(b.title || 'হিসাব', b.rows, { at: t0 + 0.1, x: 0.4, y: 0.47, w: b.w || 900, stagger: b.stagger || 0.5 });
        if (b.who) k.char(person(b.who[0]), { x: 0.85, y: 0.98, scale: 1.15, mood: b.mood || 'neutral', face: -1, at: t0 + 0.05 });
        if (b.stamp) k.stamp(b.stamp, { at: t0 + 1 + (b.rows.length * (b.stagger || 0.5)), x: 0.4, y: 0.82, size: 90, color: '#e63946' });
      }];
    },
    flow(b, t0, r) {
      return [b.bg ? world(b) : solid(r, b), () => {
        const it = b.items, px = xs(it.length, 0.15, 0.85);
        it.forEach(([p, l], i) => { const a = t0 + 0.15 + i * 0.5; k.prop(p, { x: px[i], y: 0.45, size: it.length > 3 ? 190 : 230, at: a }); if (l) k.sticker(l, { at: a + 0.1, x: px[i], y: 0.72, size: 42, rot: 0 }); if (i) k.arrow(a - 0.2, [px[i - 1] + 0.07, 0.45], [px[i] - 0.07, 0.45], { color: '#2a2140', bend: 0.1 }); });
        if (b.title) label(b.title, t0 + 0.2, 0.12, 54);
      }];
    },
    compare(b, t0, r) {
      return [solid(r, { palette: b.palette ?? 1, pattern: 'dots' }), () => {
        [['left', 0.27], ['right', 0.73]].forEach(([s, x], i) => { const side = b[s] || {}; k.card(`<div style="text-align:center;font-weight:700;color:${side.color || '#2a2140'}">${side.label || ''}</div>`, { at: t0 + 0.15 + i * 0.4, x, y: 0.72, w: 700, size: 50 }); if (side.prop) k.prop(side.prop, { x, y: 0.38, size: 280, at: t0 + 0.3 + i * 0.4 }); });
        k.sticker(b.vs || 'VS', { at: t0 + 0.6, x: 0.5, y: 0.5, size: 70, bg: '#ffd23f' }); if (b.title) label(b.title, t0 + 0.1, 0.17, 54, '#fff');
      }];
    },
    phone(b, t0, r) {
      const u = b.ui || {}, html = `<div class="ui-bar"><span>${u.title || ''}</span></div>` + (u.rows || []).map(([l, v]) => `<div class="ui-row">${l}<span class="p">${v}</span></div>`).join('') + (u.btn ? `<div class="ui-btn">${u.btn}</div>` : '');
      return [solid(r, b), () => {
        k.device(html, { kind: 'phone', at: t0 + 0.15, x: 0.32, y: 0.5, w: 420, size: 28 });
        (b.props || []).slice(0, 2).forEach((p, i) => k.prop(p, { x: 0.68 + i * 0.12, y: 0.35 + i * 0.25, size: 220, at: t0 + 0.5 + i * 0.3 }));
        if (b.sticker) label(b.sticker, t0 + 0.4, 0.12, 52, '#fff', 0.68);
      }];
    },
    timeline(b, t0, r) {
      const it = b.items, px = xs(it.length, 0.12, 0.88), y = 0.58;
      return [b.bg ? world(b) : solid(r, { palette: b.palette ?? 1, pattern: 'dots' }), () => {
        if (b.title) label(b.title, t0 + 0.1, 0.17, 54, '#fff');
        k.arrow(t0 + 0.2, [0.07, y], [0.93, y], { color: '#2a2140', width: 14, bend: 0 });
        it.forEach(([l, yr, p], i) => { const a = t0 + 0.5 + i * 0.55; if (p) k.prop(p, { x: px[i], y: y - 0.22, size: i === it.length - 1 ? 250 : 200, at: a }); k.sticker(yr, { at: a + 0.1, x: px[i], y: y + 0.1, size: 52, bg: i === it.length - 1 ? '#7be08a' : '#ffd23f', rot: 0 }); if (l) k.sticker(l, { at: a + 0.25, x: px[i], y: y + 0.22, size: 38, rot: 0 }); });
        if (b.confetti) k.confetti(t0 + 0.5 + (it.length - 1) * 0.55);
      }];
    },
    triad(b, t0, r) {
      const P = b.parties, pos = [[0.2, 0.3], [0.8, 0.3], [0.5, 0.78]];
      return [b.bg ? world(b) : solid(r, b), () => {
        P.forEach(([p, l], i) => { const a = t0 + 0.15 + i * 0.4; k.prop(p, { x: pos[i][0], y: pos[i][1], size: 220, at: a }); k.sticker(l, { at: a + 0.1, x: pos[i][0], y: pos[i][1] + 0.2, size: 44, rot: 0 }); k.arrow(a + 0.5, [pos[i][0] + (0.5 - pos[i][0]) * 0.28, pos[i][1] + (0.5 - pos[i][1]) * 0.28 + 0.04], [pos[i][0] + (0.5 - pos[i][0]) * 0.62, pos[i][1] + (0.5 - pos[i][1]) * 0.62 + 0.03], { color: '#2a2140', bend: 0.1 }); });
        k.prop(b.center || '@contract', { x: 0.5, y: 0.48, size: 260, at: t0 + 1.4 }); k.sfx(t0 + 1.5, 'ding');
        if (b.stamp) k.stamp(b.stamp, { at: t0 + 2.2, x: 0.5, y: 0.5, size: 80, color: '#e63946' });
      }];
    },
    chart(b, t0, r) {
      const mx = Math.max(...b.bars.map(x => x[1])), html = `<div style="display:flex;gap:30px;align-items:flex-end;height:300px">${b.bars.map(([l, v, c]) => `<div style="text-align:center"><div style="width:110px;height:${Math.round(260 * v / mx)}px;background:${c || '#5ec8ff'};border:5px solid #2a2140;border-radius:10px 10px 0 0"></div><div style="font-size:.6em;margin-top:6px">${l}</div></div>`).join('')}</div>`;
      return [b.bg ? world(b) : { name: 'board' }, () => { k.card(`<div style="text-align:center;font-weight:700">${b.title || ''}</div>` + html, { at: t0 + 0.15, x: 0.5, y: 0.48, w: 240 + b.bars.length * 160, size: 44 }); }];
    },
  };

  let n = 0;
  for (const b of beats) {
    const span = b.t1 - b.t0, hasMore = !!b.second || (['scene', 'quote', 'crowd'].includes(b.recipe || 'scene') && (b.props || []).length > 0), parts = span > 4.4 && hasMore ? 2 : 1;   // split a long line in two shots only when the 2nd half has something to show
    for (let p = 0; p < parts; p++) {
      const from = b.t0 + (span * p) / parts, to = b.t0 + (span * (p + 1)) / parts, r = rng(seed * 7919 + b.line * 131 + p * 17), beat = p === 0 ? b : (b.second || { recipe: 'closeup', props: (b.props || ['sparkles']).slice(0, 3), sticker: b.sticker, pattern: 'dots', palette: b.palette });
      const [bg, build, extra = {}] = R[beat.recipe || 'scene'](beat, from, r);
      k.shot(from, to, { bg, trans: p ? pool[Math.floor(r() * pool.length)] : (b.trans || pool[Math.floor(r() * pool.length)]), push: 0.04 + r() * 0.05, zoom: beat.zoom || extra.zoom || 1, ...(extra.focus ? { focus: extra.focus } : {}) }, () => { build(); const src = beat.source || b.source; if (src) k.sticker(src, { at: from + 0.5, x: 0.5, y: 0.05, size: 30, bg: '#ffffff', rot: 0 }); }); n++;   // optional small source line ("source": "উৎস: …") on data shots
    }
  }
  return n;
}
export default { run };
