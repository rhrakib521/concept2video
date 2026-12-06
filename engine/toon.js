// toon.js — bright 2D cartoon toolkit for concept2video (style: "toon" in script.json).
// Same contract as kit.js: createKit(o) -> k with a paused GSAP timeline and a deterministic window.__seek(t).
// A scene is a run of SHOTS (3–6 s each). Each shot has an illustrated background, characters, props, text and its own camera.
import { gsap } from 'gsap';

const INK = '#2a2140';
const PAL = ['#ffd23f', '#ff5d5d', '#5ec8ff', '#7be08a', '#b18cff', '#ff9f43', '#ff7eb6'];
const E = {
  lin: p => p, in: p => p * p * p, out: p => 1 - Math.pow(1 - p, 3), inOut: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  back: p => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
  elastic: p => p === 0 || p === 1 ? p : Math.pow(2, -9 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI) / 3.2) + 1,
};
// keyframe track: deterministic value at time t
function track(v0) {
  const keys = [];
  return {
    to(at, v, dur = 0.35, ease = 'inOut') { keys.push({ at, v, dur, ease }); keys.sort((a, b) => a.at - b.at); return this; },
    set(at, v) { return this.to(at, v, 0.0001, 'lin'); },
    get(t) { let v = v0; for (const k of keys) { if (t < k.at) break; const p = Math.min(1, (t - k.at) / k.dur); v = v + (k.v - v) * E[k.ease](p); } return v; },
  };
}
const within = (iv, t) => iv.find(r => t >= r[0] && t < r[1]);

// ------------------------------------------------------------------ icons (Fluent Emoji, MIT)
let ICONS = null;
async function loadIcons() {
  if (ICONS) return ICONS;
  const [flat, color] = await Promise.all(['fluent-emoji-flat', 'fluent-emoji'].map(n => fetch(`/vendor/node_modules/@iconify-json/${n}/icons.json`).then(r => r.json())));
  return (ICONS = { flat, color });
}
function iconSVG(name, set = 'flat') {
  if (name[0] === '@') { const c = BG._icons && BG._icons[name.slice(1)]; if (c) return c; console.error('custom icon not found: ' + name); return '<svg viewBox="0 0 32 32"></svg>'; }   // @panel @meter @contract @inverter (toon_bg2.js)
  const s = ICONS[set] || ICONS.flat; let ic = s.icons[name];
  if (!ic && s.aliases?.[name]) ic = s.icons[s.aliases[name].parent];
  if (!ic) { console.error('icon not found: ' + name); return '<svg viewBox="0 0 32 32"></svg>'; }
  return `<svg viewBox="0 0 ${ic.width || s.width || 32} ${ic.height || s.height || 32}" xmlns="http://www.w3.org/2000/svg">${ic.body}</svg>`;
}

// ------------------------------------------------------------------ backgrounds (flat illustration, 2040x1160 incl. overscan)
const BW = 2040, BH = 1160;
function svgWrap(inner, defs = '') { return `<svg class="t-bg" viewBox="0 0 ${BW} ${BH}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${inner}</svg>`; }
function lg(id, stops, x2 = 0, y2 = 1) { return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`; }
function rg(id, stops) { return `<radialGradient id="${id}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`; }
function stars(rand, n, h, cls = 'tw') { let s = ''; for (let i = 0; i < n; i++) { const x = rand() * BW, y = rand() * h, r = 1.5 + rand() * 3; s += `<circle class="${cls}" data-p="${(rand() * 6).toFixed(2)}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff"/>`; } return s; }
function cloud(x, y, s, fill = '#fff') { return `<g class="cloud" transform="translate(${x},${y}) scale(${s})" fill="${fill}"><ellipse cx="0" cy="0" rx="90" ry="44"/><circle cx="-40" cy="-20" r="46"/><circle cx="25" cy="-38" r="58"/><circle cx="75" cy="-6" r="40"/></g>`; }

function chateauSVG(cx, base, s = 1, lit = true) {
  const win = lit ? '#ffd666' : '#9bb3e0', wall = '#f7e3c0', wall2 = '#ecd2a6', roof = '#5d6b9a', sw = 5;
  let w = '';
  const g = (x, y, ww, hh) => { w += `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="6" fill="${win}" stroke="${INK}" stroke-width="3"/>`; };
  // wings
  const parts = [];
  parts.push(`<rect x="-520" y="-210" width="300" height="210" fill="${wall2}" stroke="${INK}" stroke-width="${sw}"/><path d="M-540,-210 L-500,-300 L-240,-300 L-200,-210 Z" fill="${roof}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  parts.push(`<rect x="220" y="-210" width="300" height="210" fill="${wall2}" stroke="${INK}" stroke-width="${sw}"/><path d="M200,-210 L240,-300 L500,-300 L540,-210 Z" fill="${roof}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  for (const x0 of [-490, 250]) for (let i = 0; i < 4; i++) { g(x0 + i * 68, -180, 40, 62); g(x0 + i * 68, -90, 40, 62); }
  // centre block + dome
  parts.push(`<rect x="-230" y="-290" width="460" height="290" fill="${wall}" stroke="${INK}" stroke-width="${sw}"/>`);
  parts.push(`<path d="M-250,-290 L-200,-360 L200,-360 L250,-290 Z" fill="${roof}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  parts.push(`<path d="M-150,-360 Q-150,-520 0,-540 Q150,-520 150,-360 Z" fill="#6f7fb3" stroke="${INK}" stroke-width="${sw}"/><path d="M-90,-375 Q-85,-490 0,-510" fill="none" stroke="#9aa8d8" stroke-width="10" stroke-linecap="round"/>`);
  parts.push(`<rect x="-24" y="-585" width="48" height="50" rx="6" fill="${wall}" stroke="${INK}" stroke-width="4"/><path d="M-32,-585 L0,-625 L32,-585 Z" fill="${roof}" stroke="${INK}" stroke-width="4"/>`);
  for (let i = 0; i < 5; i++) { g(-200 + i * 84, -255, 48, 78); g(-200 + i * 84, -140, 48, 78); }
  parts.push(`<path d="M-60,0 L-60,-70 Q0,-120 60,-70 L60,0 Z" fill="${win}" stroke="${INK}" stroke-width="4"/>`);
  return `<g transform="translate(${cx},${base}) scale(${s})">${parts.join('')}${w}</g>`;
}

const BG = {
  // plain colour + pattern (for kinetic-text shots)
  solid(o, rand) {
    const c = o.color || '#ffd23f', c2 = o.color2 || shade(c, -0.12);
    let pat = '';
    if (o.pattern === 'rays' || !o.pattern) { for (let i = 0; i < 24; i++) { const a0 = i / 24 * Math.PI * 2, a1 = a0 + Math.PI / 24; pat += `<path d="M${BW / 2},${BH / 2} L${BW / 2 + Math.cos(a0) * 2400},${BH / 2 + Math.sin(a0) * 2400} L${BW / 2 + Math.cos(a1) * 2400},${BH / 2 + Math.sin(a1) * 2400} Z" fill="${c2}"/>`; } pat = `<g class="spin" style="transform-origin:${BW / 2}px ${BH / 2}px">${pat}</g>`; }
    if (o.pattern === 'dots') { for (let y = 20; y < BH; y += 56) for (let x = (y / 56 % 2) * 28 + 20; x < BW; x += 56) pat += `<circle cx="${x}" cy="${y}" r="7" fill="${c2}"/>`; }
    if (o.pattern === 'grid') { for (let x = 0; x < BW; x += 80) pat += `<rect x="${x}" y="0" width="4" height="${BH}" fill="${c2}"/>`; for (let y = 0; y < BH; y += 80) pat += `<rect x="0" y="${y}" width="${BW}" height="4" fill="${c2}"/>`; }
    return svgWrap(`<rect width="${BW}" height="${BH}" fill="${c}"/>${pat}<rect width="${BW}" height="${BH}" fill="url(#sv)"/>`, rg('sv', [[0.5, '#fff', 0.25], [1, '#fff', 0]]));
  },
  sky(o, rand) {
    const defs = lg('sk', [[0, '#62b8ff'], [0.7, '#bfe6ff'], [1, '#e6f6ff']]) + rg('sun', [[0, '#fff6c4'], [0.4, '#ffe066'], [1, '#ffd23f', 0]]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#sk)"/><circle cx="1650" cy="230" r="260" fill="url(#sun)"/><circle cx="1650" cy="230" r="95" fill="#ffd23f" stroke="${INK}" stroke-width="5"/>`;
    s += cloud(300, 220, 1.1) + cloud(900, 150, 0.8) + cloud(1300, 300, 0.9) + cloud(1900, 170, 0.7);
    s += `<path d="M0,820 Q400,680 900,800 T2040,760 L2040,1160 L0,1160 Z" fill="#8fd694" stroke="${INK}" stroke-width="5"/><path d="M0,920 Q600,820 1200,930 T2040,900 L2040,1160 L0,1160 Z" fill="#5fbf6e" stroke="${INK}" stroke-width="5"/>`;
    return svgWrap(s, defs);
  },
  night(o, rand) {
    const defs = lg('nk', [[0, '#26236b'], [0.55, '#5a3f98'], [0.85, '#c8608f'], [1, '#ff9a7a']]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#nk)"/>${stars(rand, 120, 600)}<circle cx="1680" cy="200" r="70" fill="#fff4d6" stroke="${INK}" stroke-width="5"/><circle cx="1705" cy="185" r="62" fill="#5a3f98" opacity=".0"/>`;
    s += `<path d="M0,900 Q500,820 1000,880 T2040,860 L2040,1160 L0,1160 Z" fill="#3c6d5a" stroke="${INK}" stroke-width="5"/>`;
    return svgWrap(s, defs);
  },
  // the château at dusk (or day) with garden and fountain
  palace(o, rand) {
    const day = o.time === 'day';
    const defs = (day ? lg('pk', [[0, '#5fb6ff'], [1, '#d9f1ff']]) : lg('pk', [[0, '#2c2a78'], [0.5, '#6a46a8'], [0.8, '#e0708f'], [1, '#ffb27a']])) + rg('wg', [[0, '#ffd666', 0.55], [1, '#ffd666', 0]]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#pk)"/>` + (day ? cloud(300, 200, 1) + cloud(1600, 160, 0.8) : stars(rand, 90, 420));
    if (!day) s += `<ellipse cx="1020" cy="600" rx="760" ry="330" fill="url(#wg)"/>`;
    s += `<rect x="0" y="760" width="${BW}" height="400" fill="${day ? '#7cc77a' : '#3f8a5f'}"/>`;
    s += chateauSVG(1020, 770, 1.05, !day);
    // terrace + lawns + hedges
    s += `<path d="M0,770 L2040,770 L2040,800 L0,800 Z" fill="#e9d3a8" stroke="${INK}" stroke-width="5"/>`;
    s += `<path d="M560,1160 L860,800 L1180,800 L1480,1160 Z" fill="#e9d3a8" stroke="${INK}" stroke-width="5"/>`;
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x = 1020 + side * (330 + i * 150), y = 860 + i * 70, h = 70 + i * 18;
      s += `<path d="M${x - h * 0.35},${y} L${x},${y - h} L${x + h * 0.35},${y} Z" fill="${day ? '#3f9a54' : '#2f6e48'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    }
    // fountain
    s += `<ellipse cx="1020" cy="960" rx="170" ry="40" fill="#7fd0ff" stroke="${INK}" stroke-width="5"/><rect x="1005" y="880" width="30" height="80" fill="#e9d3a8" stroke="${INK}" stroke-width="4"/>`;
    s += `<g class="jets" fill="none" stroke="#bfeaff" stroke-width="7" stroke-linecap="round"><path d="M1020,885 Q960,800 900,950"/><path d="M1020,885 Q1080,800 1140,950"/><path d="M1020,885 L1020,790"/></g>`;
    return svgWrap(s, defs);
  },
  // grand interior: pilasters, arched windows, chandelier, red carpet (optional throne)
  hall(o, rand) {
    const defs = lg('hw', [[0, '#ffe9c7'], [1, '#ffd29a']]) + lg('hf', [[0, '#d99a62'], [1, '#b8743f']]) + rg('cg', [[0, '#fff3b0', 0.9], [1, '#ffd23f', 0]]) + lg('hwin', [[0, '#3e3a8f'], [1, '#e3779a']]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#hw)"/>`;
    for (let i = 0; i < 4; i++) { const x = 250 + i * 520; s += `<path d="M${x},760 L${x},330 Q${x + 120},180 ${x + 240},330 L${x + 240},760 Z" fill="url(#hwin)" stroke="${INK}" stroke-width="6"/><path d="M${x + 120},230 L${x + 120},760 M${x},520 L${x + 240},520" stroke="${INK}" stroke-width="5"/>${stars(rand, 6, 0).replace(/cy="0"/g, `cy="${400}"`)}`; }
    for (let i = 0; i < 5; i++) { const x = 160 + i * 520; s += `<rect x="${x - 34}" y="140" width="68" height="640" fill="#f5c98a" stroke="${INK}" stroke-width="5"/><rect x="${x - 50}" y="120" width="100" height="40" rx="8" fill="#ffc43d" stroke="${INK}" stroke-width="5"/>`; }
    // curtains
    for (const x of [0, BW - 170]) s += `<path d="M${x},0 L${x + 170},0 Q${x + 120},400 ${x + 150},800 L${x},800 Z" fill="#d63b4a" stroke="${INK}" stroke-width="6"/>`;
    s += `<rect x="0" y="0" width="${BW}" height="70" fill="#d63b4a" stroke="${INK}" stroke-width="6"/>`;
    // floor + carpet
    s += `<rect x="0" y="780" width="${BW}" height="380" fill="url(#hf)" stroke="${INK}" stroke-width="6"/>`;
    for (let i = -10; i < 22; i++) s += `<path d="M${1020 + i * 60},780 L${1020 + i * 220},1160" stroke="#a9673a" stroke-width="3" opacity=".5"/>`;
    s += `<path d="M900,780 L1140,780 L1400,1160 L640,1160 Z" fill="#d63b4a" stroke="${INK}" stroke-width="6"/><path d="M925,780 L1115,780 L1340,1160 L700,1160 Z" fill="none" stroke="#ffc43d" stroke-width="6"/>`;
    if (o.throne) s += `<g transform="translate(1020,780)"><path d="M-110,0 L-110,-300 Q0,-400 110,-300 L110,0 Z" fill="#d63b4a" stroke="${INK}" stroke-width="6"/><path d="M-80,-20 L-80,-270 Q0,-340 80,-270 L80,-20 Z" fill="#3456d6" stroke="${INK}" stroke-width="5"/><rect x="-130" y="-120" width="260" height="120" rx="16" fill="#ffc43d" stroke="${INK}" stroke-width="6"/></g>`;
    // chandelier
    s += `<circle cx="1020" cy="230" r="220" fill="url(#cg)"/><path d="M1020,70 L1020,170" stroke="${INK}" stroke-width="5"/><path d="M900,200 Q1020,300 1140,200" fill="none" stroke="#ffc43d" stroke-width="12" stroke-linecap="round"/><path d="M900,200 Q1020,300 1140,200" fill="none" stroke="${INK}" stroke-width="4"/>`;
    for (let i = 0; i < 5; i++) { const x = 900 + i * 60, y = 200 + (i === 0 || i === 4 ? 0 : i === 2 ? 40 : 30); s += `<rect x="${x - 6}" y="${y - 40}" width="12" height="36" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse class="flame" data-p="${i}" cx="${x}" cy="${y - 50}" rx="7" ry="12" fill="#ffb02e"/>`; }
    return svgWrap(s, defs);
  },
  // stone cell: barred window, light beam, straw
  prison(o, rand) {
    const defs = lg('pw', [[0, '#a9b3d6'], [1, '#8e98bf']]) + lg('beam', [[0, '#fff3b0'], [1, '#fff3b0']]) ;
    let s = `<rect width="${BW}" height="${BH}" fill="url(#pw)"/>`;
    for (let y = 0; y < 820; y += 70) for (let x = (y / 70 % 2) * -70; x < BW; x += 140) s += `<rect x="${x + 4}" y="${y + 4}" width="132" height="62" rx="10" fill="#b8c1e0" stroke="#7d87ad" stroke-width="3"/>`;
    s += `<rect x="0" y="820" width="${BW}" height="340" fill="#7f88ad" stroke="${INK}" stroke-width="6"/>`;
    s += `<path d="M880,190 L1160,190 L1520,1160 L620,1160 Z" fill="url(#beam)" opacity=".28"/>`;
    s += `<rect x="880" y="160" width="280" height="200" rx="10" fill="#8fd0ff" stroke="${INK}" stroke-width="7"/>${cloud(1000, 280, 0.45)}`;
    for (let i = 1; i < 5; i++) s += `<rect x="${880 + i * 56 - 7}" y="160" width="14" height="200" fill="#55607f" stroke="${INK}" stroke-width="3"/>`;
    s += `<path d="M300,930 Q380,860 470,900 Q560,850 640,930 L660,960 L280,960 Z" fill="#ffcf5c" stroke="${INK}" stroke-width="5"/>`;
    s += `<path d="M1600,300 q30,60 0,120 q-30,60 0,120" fill="none" stroke="#55607f" stroke-width="12" stroke-linecap="round"/><circle cx="1600" cy="290" r="16" fill="none" stroke="#55607f" stroke-width="8"/>`;
    return svgWrap(s, defs);
  },
  // bright modern office with city window
  office(o, rand) {
    const defs = lg('ow', [[0, '#eef5ff'], [1, '#dde9fb']]) + lg('osk', [[0, '#7cc4ff'], [1, '#d6efff']]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#ow)"/>`;
    s += `<rect x="1080" y="120" width="820" height="560" rx="12" fill="url(#osk)" stroke="${INK}" stroke-width="7"/>${cloud(1300, 230, 0.6)}`;
    const blds = [[1100, 380, 130, '#6d8fd6'], [1240, 300, 110, '#8aa9e8'], [1360, 420, 150, '#5b7cc9'], [1520, 260, 120, '#7b99de'], [1650, 360, 140, '#6d8fd6'], [1790, 440, 100, '#8aa9e8']];
    for (const [x, y, w, c] of blds) { s += `<rect x="${x}" y="${y}" width="${w}" height="${680 - y}" fill="${c}" stroke="${INK}" stroke-width="4"/>`; for (let yy = y + 20; yy < 660; yy += 44) for (let xx = x + 16; xx < x + w - 20; xx += 34) s += `<rect x="${xx}" y="${yy}" width="16" height="22" fill="#d9e8ff"/>`; }
    s += `<path d="M1490,120 L1490,680 M1080,400 L1900,400" stroke="${INK}" stroke-width="7"/>`;
    s += `<rect x="0" y="820" width="${BW}" height="340" fill="#cdd5ee" stroke="${INK}" stroke-width="6"/>`;
    s += `<circle cx="500" cy="260" r="80" fill="#fff" stroke="${INK}" stroke-width="7"/><path d="M500,260 L500,210 M500,260 L535,280" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    s += `<rect x="160" y="420" width="260" height="190" rx="10" fill="#ffd23f" stroke="${INK}" stroke-width="6"/><path d="M190,570 L250,510 L300,545 L380,460" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<g transform="translate(1960,820)"><rect x="-60" y="-110" width="120" height="110" rx="12" fill="#ff9f43" stroke="${INK}" stroke-width="6"/><path d="M0,-110 Q-90,-220 -60,-300 Q-10,-220 0,-110 Q20,-260 70,-310 Q80,-200 0,-110" fill="#5fbf6e" stroke="${INK}" stroke-width="5"/></g>`;
    return svgWrap(s, defs);
  },
  // warm study at night: window with Jupiter, telescope
  study(o, rand) {
    const defs = lg('sw', [[0, '#ffe2b5'], [1, '#f7c98d']]) + lg('sn', [[0, '#26236b'], [1, '#5a3f98']]) + rg('cdl', [[0, '#fff3b0', 0.8], [1, '#ffd23f', 0]]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#sw)"/>`;
    s += `<path d="M1120,760 L1120,260 Q1420,60 1720,260 L1720,760 Z" fill="url(#sn)" stroke="${INK}" stroke-width="8"/>${stars(rand, 40, 0).replace(/cy="0"/g, () => `cy="${(300 + rand() * 400).toFixed(0)}"`).replace(/cx="(\d+)"/g, () => `cx="${(1160 + rand() * 520).toFixed(0)}"`)}`;
    s += `<circle cx="1420" cy="430" r="60" fill="#e9c08f" stroke="${INK}" stroke-width="5"/><path d="M1362,412 Q1420,404 1478,412 M1360,440 Q1420,450 1480,440" stroke="#b9784f" stroke-width="8" fill="none"/>`;
    s += `<path d="M1420,90 L1420,760 M1120,500 L1720,500" stroke="${INK}" stroke-width="6" opacity=".9"/>`;
    s += `<rect x="0" y="820" width="${BW}" height="340" fill="#b8743f" stroke="${INK}" stroke-width="6"/>`;
    s += `<g transform="translate(900,820)"><path d="M-80,0 L0,-220 L80,0 M0,-220 L0,0" stroke="#7a4a2a" stroke-width="12" stroke-linecap="round"/><g transform="translate(0,-230) rotate(-28)"><rect x="-150" y="-26" width="300" height="52" rx="14" fill="#ffc43d" stroke="${INK}" stroke-width="6"/><rect x="130" y="-34" width="40" height="68" rx="8" fill="#d63b4a" stroke="${INK}" stroke-width="5"/></g></g>`;
    s += `<circle cx="300" cy="640" r="150" fill="url(#cdl)"/><rect x="200" y="700" width="260" height="120" rx="10" fill="#7a4a2a" stroke="${INK}" stroke-width="6"/><rect x="290" y="620" width="22" height="80" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse class="flame" data-p="1" cx="301" cy="605" rx="9" ry="16" fill="#ffb02e"/>`;
    return svgWrap(s, defs);
  },
  // warm restaurant dining room (opts: counter:true adds a counter with a POS terminal on the right; night:true dusk windows)
  restaurant(o, rand) {
    const defs = lg('rw', [[0, '#ffe7c4'], [1, '#ffd29c']]) + lg('rwin', o.night === false ? [[0, '#7cc4ff'], [1, '#d6efff']] : [[0, '#3e3a8f'], [0.6, '#b85c9e'], [1, '#ff9a7a']]) + rg('lamp', [[0, '#fff3b0', 0.9], [1, '#ffd23f', 0]]) + lg('rf', [[0, '#c98a55'], [1, '#a86a3a']]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#rw)"/>`;
    // windows with city skyline
    for (let i = 0; i < 3; i++) { const x = 180 + i * 600; s += `<rect x="${x}" y="150" width="420" height="440" rx="16" fill="url(#rwin)" stroke="${INK}" stroke-width="7"/>`;
      for (let b = 0; b < 5; b++) { const bx = x + 15 + b * 82, bh = 90 + ((b * 53 + i * 31) % 120); s += `<rect x="${bx}" y="${590 - bh}" width="66" height="${bh}" fill="#4a3f8f" opacity=".75"/>`; for (let yy = 600 - bh; yy < 580; yy += 26) s += `<rect x="${bx + 12}" y="${yy}" width="10" height="12" fill="#ffd666" opacity=".8"/><rect x="${bx + 40}" y="${yy}" width="10" height="12" fill="#ffd666" opacity=".6"/>`; }
      s += `<path d="M${x + 210},150 L${x + 210},590" stroke="${INK}" stroke-width="6"/>`;
      s += `<path d="M${x - 20},140 Q${x + 210},200 ${x + 440},140" fill="none" stroke="#7a4a2a" stroke-width="3"/>` + [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map(f => `<circle class="tw" data-p="${f * 9}" cx="${x - 20 + 460 * f}" cy="${140 + 60 * 4 * f * (1 - f) * 0.9}" r="7" fill="#ffd666"/>`).join('');
    }
    // wainscot + floor
    s += `<rect x="0" y="640" width="${BW}" height="200" fill="#d98c5a" stroke="${INK}" stroke-width="6"/>`;
    for (let x = 30; x < BW; x += 170) s += `<rect x="${x}" y="665" width="130" height="150" rx="10" fill="none" stroke="#b86e3e" stroke-width="5"/>`;
    s += `<rect x="0" y="840" width="${BW}" height="320" fill="url(#rf)" stroke="${INK}" stroke-width="6"/>`;
    for (let x = -40; x < BW; x += 150) s += `<path d="M${x},840 L${x - 60},1160" stroke="#93582c" stroke-width="3" opacity=".6"/>`;
    // pendant lamps
    for (const x of [470, 1070, 1670]) s += `<circle cx="${x}" cy="300" r="190" fill="url(#lamp)"/><path d="M${x},0 L${x},230" stroke="${INK}" stroke-width="4"/><path d="M${x - 70},300 Q${x},200 ${x + 70},300 Z" fill="#ff9f43" stroke="${INK}" stroke-width="6"/><ellipse cx="${x}" cy="305" rx="22" ry="10" fill="#fff6c4"/>`;
    // tables with food
    const table = (x, y) => `<g transform="translate(${x},${y})"><rect x="-150" y="-10" width="300" height="34" rx="10" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M-150,24 L-130,120 L130,120 L150,24 Z" fill="#e94f4f" stroke="${INK}" stroke-width="5"/><path d="M-110,24 L-110,120 M-40,24 L-40,120 M40,24 L40,120 M110,24 L110,120" stroke="#fff" stroke-width="10" opacity=".7"/><ellipse cx="-60" cy="-14" rx="46" ry="12" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse cx="-60" cy="-22" rx="30" ry="12" fill="#ffb02e"/><ellipse cx="60" cy="-14" rx="46" ry="12" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse cx="60" cy="-22" rx="30" ry="12" fill="#7be08a"/><rect x="-8" y="-60" width="16" height="44" rx="6" fill="#5ec8ff" stroke="${INK}" stroke-width="3"/></g>`;
    if (!o.counter) s += table(260, 820) + table(1780, 820);
    else {
      s += table(260, 820);
      s += `<g transform="translate(1480,860)"><rect x="-330" y="-150" width="760" height="460" rx="14" fill="#a8663a" stroke="${INK}" stroke-width="7"/><rect x="-350" y="-170" width="800" height="44" rx="12" fill="#d99a62" stroke="${INK}" stroke-width="7"/>`
        + `<rect x="-30" y="-380" width="300" height="200" rx="16" fill="#2a2140" stroke="${INK}" stroke-width="6"/><rect x="-14" y="-364" width="268" height="168" rx="8" fill="#5ec8ff"/><rect x="100" y="-180" width="40" height="20" fill="#55607f"/>`
        + `<rect x="2" y="-350" width="120" height="16" rx="6" fill="#fff"/><rect x="2" y="-322" width="200" height="12" rx="6" fill="#fff" opacity=".7"/><rect x="2" y="-300" width="180" height="12" rx="6" fill="#fff" opacity=".7"/><rect x="150" y="-246" width="90" height="34" rx="10" fill="#7be08a" stroke="${INK}" stroke-width="3"/>`
        + `<ellipse cx="-200" cy="-182" rx="44" ry="14" fill="#ffc43d" stroke="${INK}" stroke-width="4"/><path d="M-236,-184 Q-200,-240 -164,-184" fill="#ffc43d" stroke="${INK}" stroke-width="4"/></g>`;
    }
    // plants
    s += `<g transform="translate(60,840)"><rect x="-40" y="-80" width="80" height="80" rx="10" fill="#ff7eb6" stroke="${INK}" stroke-width="5"/><path d="M0,-80 Q-70,-200 -40,-260 Q-5,-180 0,-80 Q20,-230 70,-270 Q80,-170 0,-80" fill="#5fbf6e" stroke="${INK}" stroke-width="5"/></g>`;
    return svgWrap(s, defs);
  },
  // bright restaurant kitchen: tiles, hood, stove with flames, ticket rail, steel counter
  kitchen(o, rand) {
    const defs = lg('kt', [[0, '#e3f6f1'], [1, '#cfeee6']]) + lg('ks', [[0, '#d5deea'], [1, '#aebbd0']]) + rg('kfl', [[0, '#fff3b0', 0.8], [1, '#ff9f43', 0]]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#kt)"/>`;
    for (let y = 0; y < 760; y += 60) for (let x = 0; x < BW; x += 60) s += `<rect x="${x + 2}" y="${y + 2}" width="56" height="56" rx="6" fill="none" stroke="#b9e3d8" stroke-width="3"/>`;
    // ticket rail with orders
    s += `<rect x="560" y="140" width="920" height="16" rx="8" fill="#9aa8bf" stroke="${INK}" stroke-width="4"/>`;
    for (let i = 0; i < 6; i++) { const x = 600 + i * 145; s += `<g transform="rotate(${(i % 2 ? 3 : -3)} ${x + 50} 160)"><rect x="${x}" y="150" width="104" height="150" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="${x + 14}" y="172" width="60" height="10" rx="5" fill="${INK}" opacity=".7"/><rect x="${x + 14}" y="196" width="76" height="8" rx="4" fill="${INK}" opacity=".3"/><rect x="${x + 14}" y="214" width="66" height="8" rx="4" fill="${INK}" opacity=".3"/><rect x="${x + 14}" y="232" width="72" height="8" rx="4" fill="${INK}" opacity=".3"/></g>`; }
    // hood
    s += `<path d="M120,330 L520,330 L470,200 L170,200 Z" fill="#c4cfdf" stroke="${INK}" stroke-width="6"/><rect x="250" y="0" width="140" height="200" fill="#b3bfd2" stroke="${INK}" stroke-width="6"/>`;
    // hanging pans
    s += `<path d="M1560,120 L1960,120" stroke="#7d87ad" stroke-width="10" stroke-linecap="round"/>`;
    for (const [x, r] of [[1620, 54], [1740, 70], [1880, 46]]) s += `<path d="M${x},120 L${x},${190}" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="${190 + r}" r="${r}" fill="#55607f" stroke="${INK}" stroke-width="6"/><circle cx="${x}" cy="${190 + r}" r="${r * 0.65}" fill="#6d789a"/>`;
    // counter + stove
    s += `<rect x="0" y="740" width="${BW}" height="420" fill="url(#ks)" stroke="${INK}" stroke-width="7"/><rect x="0" y="720" width="${BW}" height="40" fill="#e9eef6" stroke="${INK}" stroke-width="6"/>`;
    for (let x = 60; x < BW; x += 340) s += `<rect x="${x}" y="800" width="280" height="300" rx="12" fill="none" stroke="#8e9bb3" stroke-width="5"/><rect x="${x + 110}" y="830" width="60" height="12" rx="6" fill="#8e9bb3"/>`;
    s += `<circle cx="320" cy="700" r="150" fill="url(#kfl)"/>`;
    for (const [x, c] of [[230, '#e94f4f'], [410, '#55607f']]) s += `<ellipse class="flame" data-p="${x}" cx="${x}" cy="712" rx="60" ry="14" fill="#ff9f43" opacity=".9"/><path d="M${x - 70},700 L${x - 60},610 L${x + 60},610 L${x + 70},700 Z" fill="${c}" stroke="${INK}" stroke-width="6"/><ellipse cx="${x}" cy="610" rx="64" ry="14" fill="${shade(c, 0.2)}" stroke="${INK}" stroke-width="5"/>`;
    s += `<g class="steam" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"><path d="M210,580 q-20,-40 0,-80 q20,-40 0,-80"/><path d="M420,580 q20,-40 0,-80 q-20,-40 0,-80"/></g>`;
    return svgWrap(s, defs);
  },
  // Bangladeshi village: paddy fields, tin-roof homes, banana & coconut trees, pond (opts: time: 'day'|'dusk')
  village(o, rand) {
    const dusk = o.time === 'dusk';
    const defs = (dusk ? lg('vs', [[0, '#5b4fb0'], [0.6, '#e98a8a'], [1, '#ffc27a']]) : lg('vs', [[0, '#6cc3ff'], [0.75, '#c9ecff'], [1, '#eaf7ff']])) + rg('vsun', [[0, '#fff3c4'], [1, '#ffd23f', 0]]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#vs)"/>`;
    s += dusk ? `<circle cx="1500" cy="560" r="260" fill="url(#vsun)"/><circle cx="1500" cy="560" r="90" fill="#ff9f43" stroke="${INK}" stroke-width="5"/>` : `<circle cx="1650" cy="200" r="230" fill="url(#vsun)"/><circle cx="1650" cy="200" r="85" fill="#ffd23f" stroke="${INK}" stroke-width="5"/>` + cloud(380, 200, 1) + cloud(1000, 140, 0.7);
    s += `<path d="M0,640 Q500,580 1000,630 T2040,610 L2040,1160 L0,1160 Z" fill="${dusk ? '#4f8f5a' : '#79c96b'}" stroke="${INK}" stroke-width="5"/>`;
    // paddy rows
    for (let y = 700; y < 1160; y += 46) s += `<path d="M0,${y} Q1020,${y - 22} 2040,${y}" fill="none" stroke="${dusk ? '#3f7a4a' : '#5fb35a'}" stroke-width="5" opacity=".7"/>`;
    // homes with tin roofs
    const home = (x, y, sc, wall) => `<g transform="translate(${x},${y}) scale(${sc})"><rect x="-120" y="-150" width="240" height="150" fill="${wall}" stroke="${INK}" stroke-width="6"/><path d="M-150,-140 L0,-240 L150,-140 Z" fill="#9aa8bf" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>${[-110, -80, -50, -20, 10, 40, 70, 100].map(dx => `<path d="M${dx},-215 L${dx * 1.25},-145" stroke="#7d87ad" stroke-width="3"/>`).join('')}<rect x="-30" y="-100" width="60" height="100" fill="#8a5a32" stroke="${INK}" stroke-width="5"/><rect x="-95" y="-110" width="44" height="40" fill="${dusk ? '#ffd666' : '#bfe6ff'}" stroke="${INK}" stroke-width="4"/><rect x="51" y="-110" width="44" height="40" fill="${dusk ? '#ffd666' : '#bfe6ff'}" stroke="${INK}" stroke-width="4"/></g>`;
    s += home(420, 660, 0.9, '#e9c99a') + home(1250, 640, 0.75, '#d9b07a');
    // banana + coconut trees
    const banana = (x, y, sc) => `<g transform="translate(${x},${y}) scale(${sc})"><path d="M-8,0 L-4,-200 L8,-200 L10,0 Z" fill="#8bbf5a" stroke="${INK}" stroke-width="5"/>${[[-1, -30], [1, -10], [-1, 20], [1, 40]].map(([d, r]) => `<path d="M0,-200 q${d * 90},${-60 + r} ${d * 170},${10 + r} q${-d * 80},${-10} ${-d * 170},${-10 - r} Z" fill="#5fbf6e" stroke="${INK}" stroke-width="4"/>`).join('')}</g>`;
    const coco = (x, y, sc) => `<g transform="translate(${x},${y}) scale(${sc})"><path d="M-10,0 Q10,-200 30,-380 L46,-378 Q30,-200 12,0 Z" fill="#a8703f" stroke="${INK}" stroke-width="5"/>${[-150, -100, -40, 20, 80, 140].map(a => `<path d="M38,-380 q${Math.cos(a * Math.PI / 180) * 90},${-40 + Math.abs(a) * 0.3} ${Math.cos(a * Math.PI / 180) * 190},${30 + Math.abs(a) * 0.5} q${-Math.cos(a * Math.PI / 180) * 90},-20 ${-Math.cos(a * Math.PI / 180) * 190},${-30 - Math.abs(a) * 0.5} Z" fill="#3f9a54" stroke="${INK}" stroke-width="4"/>`).join('')}<circle cx="30" cy="-372" r="14" fill="#8a5a32" stroke="${INK}" stroke-width="3"/></g>`;
    s += coco(150, 700, 1) + banana(700, 650, 0.9) + coco(1820, 680, 1.1) + banana(1580, 640, 0.8);
    // pond
    s += `<ellipse cx="1000" cy="950" rx="300" ry="70" fill="${dusk ? '#7a8fd6' : '#7fd0ff'}" stroke="${INK}" stroke-width="5"/><path d="M820,950 q40,-12 80,0 M1000,965 q40,-12 80,0" stroke="#fff" stroke-width="5" fill="none" opacity=".7"/>`;
    return svgWrap(s, defs);
  },
  // village grocery shop (মুদি দোকান): opts dark:true (load-shedding, candle light), solar:true (panel on the roof), sign:'রহিম স্টোর'
  shop(o, rand) {
    const dark = !!o.dark, night = dark || !!o.night;
    const defs = (night ? lg('ss', [[0, '#2f2a6e'], [1, '#6b4fa8']]) : lg('ss', [[0, '#7cc4ff'], [1, '#e2f4ff']])) + rg('bulb', [[0, '#fff3b0', 0.85], [1, '#ffd23f', 0]]) + rg('cdl', [[0, '#ffd27a', 0.6], [1, '#ff9f43', 0]]);
    let s = `<rect width="${BW}" height="${BH}" fill="url(#ss)"/>` + (night ? stars(rand, 60, 300) : cloud(300, 160, 0.8) + cloud(1700, 120, 0.6));
    // shop shell
    s += `<rect x="300" y="300" width="1440" height="620" fill="${dark ? '#8a6a4a' : '#e9b77a'}" stroke="${INK}" stroke-width="7"/>`;
    s += `<path d="M240,310 L1800,310 L1720,200 L320,200 Z" fill="#9aa8bf" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
    for (let x = 360; x < 1720; x += 60) s += `<path d="M${x},205 L${x - 20},305" stroke="#7d87ad" stroke-width="4"/>`;
    if (o.solar) s += `<g transform="translate(1020,170)"><path d="M-360,0 L-300,-120 L300,-120 L360,0 Z" fill="#2b4fa8" stroke="${INK}" stroke-width="7"/>${[-240, -120, 0, 120, 240].map(x => `<path d="M${x},-118 L${x * 1.18},0" stroke="#8fb4ff" stroke-width="4"/>`).join('')}<path d="M-330,-60 L330,-60" stroke="#8fb4ff" stroke-width="4"/><path d="M-300,-118 L-120,-118 L-170,-40 Z" fill="#fff" opacity=".25"/></g>`;
    // signboard
    s += `<rect x="620" y="225" width="800" height="110" rx="14" fill="#1f6b4f" stroke="${INK}" stroke-width="7"/><text x="1020" y="303" text-anchor="middle" font-family="Hind Siliguri, sans-serif" font-weight="700" font-size="66" fill="#fff">${o.sign || 'রহিম স্টোর'}</text>`;
    // shelves with goods
    s += `<rect x="380" y="380" width="1280" height="460" fill="${dark ? '#5a4632' : '#c98d5a'}" stroke="${INK}" stroke-width="6"/>`;
    const cols = ['#e94f4f', '#ffd23f', '#5ec8ff', '#7be08a', '#ff9f43', '#b18cff', '#ff7eb6'];
    for (let row = 0; row < 3; row++) { const y = 400 + row * 145; s += `<rect x="390" y="${y + 120}" width="1260" height="14" fill="#7a4a2a"/>`;
      for (let x = 410; x < 1630; x += 62) { const h = 60 + ((x * 7 + row * 13) % 50), c = cols[(x / 62 + row * 3) % cols.length | 0]; s += ((x / 62 | 0) % 3 === 0) ? `<rect x="${x}" y="${y + 120 - h}" width="46" height="${h}" rx="6" fill="${c}" stroke="${INK}" stroke-width="3" opacity="${dark ? .55 : 1}"/>` : `<path d="M${x},${y + 120} L${x + 4},${y + 120 - h} Q${x + 23},${y + 108 - h} ${x + 42},${y + 120 - h} L${x + 46},${y + 120} Z" fill="${c}" stroke="${INK}" stroke-width="3" opacity="${dark ? .55 : 1}"/>`; } }
    // fridge
    s += `<rect x="1470" y="560" width="170" height="300" rx="14" fill="${dark ? '#9aa8bf' : '#e9eef6'}" stroke="${INK}" stroke-width="6"/><rect x="1490" y="590" width="130" height="120" rx="8" fill="${dark ? '#55607f' : '#bfe6ff'}" stroke="${INK}" stroke-width="4"/><text x="1555" y="660" text-anchor="middle" font-size="40">${dark ? '' : '🍦'}</text>`;
    // hanging bulb (on) or candle (dark)
    if (dark) s += `<circle cx="760" cy="830" r="220" fill="url(#cdl)"/><rect x="745" y="790" width="30" height="60" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse class="flame" data-p="2" cx="760" cy="775" rx="11" ry="20" fill="#ffb02e"/>`;
    else s += `<circle cx="1020" cy="430" r="240" fill="url(#bulb)"/><path d="M1020,335 L1020,400" stroke="${INK}" stroke-width="4"/><circle cx="1020" cy="420" r="24" fill="#fff6c4" stroke="${INK}" stroke-width="4"/>`;
    // counter + ground
    s += `<rect x="300" y="840" width="1440" height="90" fill="#a8663a" stroke="${INK}" stroke-width="7"/><rect x="0" y="920" width="${BW}" height="240" fill="${night ? '#8a7a6a' : '#d9c39a'}" stroke="${INK}" stroke-width="6"/>`;
    if (dark) s += `<rect width="${BW}" height="${BH}" fill="#1a1440" opacity=".25"/>`;
    return svgWrap(s, defs);
  },
  // green chalkboard for numbers and ledgers
  board(o, rand) {
    const defs = rg('bd', [[0, '#2f7d5f'], [1, '#1f5a44']]);
    let s = `<rect width="${BW}" height="${BH}" fill="#8a5a32"/><rect x="40" y="40" width="${BW - 80}" height="${BH - 80}" rx="18" fill="url(#bd)" stroke="${INK}" stroke-width="8"/>`;
    for (let i = 0; i < 40; i++) s += `<path d="M${rand() * BW},${rand() * BH} q${30 + rand() * 80},${(rand() - 0.5) * 20} ${60 + rand() * 160},0" stroke="#fff" stroke-width="${2 + rand() * 4}" opacity=".05" fill="none"/>`;
    s += `<rect x="40" y="${BH - 110}" width="${BW - 80}" height="30" fill="#a8703f" stroke="${INK}" stroke-width="5"/><rect x="300" y="${BH - 122}" width="80" height="16" rx="4" fill="#fff"/><rect x="420" y="${BH - 120}" width="60" height="14" rx="4" fill="#ffd23f"/>`;
    return svgWrap(s, defs);
  },
  space(o, rand) {
    const defs = lg('spc', [[0, '#1f1d5c'], [1, '#43308a']]) + rg('neb1', [[0, '#ff7eb6', 0.55], [1, '#ff7eb6', 0]]) + rg('neb2', [[0, '#5ec8ff', 0.5], [1, '#5ec8ff', 0]]);
    return svgWrap(`<rect width="${BW}" height="${BH}" fill="url(#spc)"/><ellipse cx="500" cy="300" rx="700" ry="380" fill="url(#neb1)"/><ellipse cx="1600" cy="850" rx="700" ry="400" fill="url(#neb2)"/>${stars(rand, 220, BH)}`, defs);
  },
};
Object.assign(BG, (await import('./toon_bg2.js')).default({ svgWrap, lg, rg, cloud, stars, shade, INK, BW, BH }));   // extra backgrounds: paddy river bazaar city home rooftop school
function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))); return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }

// ------------------------------------------------------------------ characters
export const CAST = {
  king: { skin: '#f6c9a0', outfit: 'robe', color: '#3456d6', hair: 'wig', hairColor: '#3a2a22', hat: 'crown', mustache: true },
  noble: { skin: '#f3c39b', outfit: 'coat', color: '#8e5cd9', hair: 'wig', hairColor: '#8a5a32', mustache: true },
  guard: { skin: '#e9b48a', outfit: 'coat', color: '#2f62c9', hair: 'short', hairColor: '#4a3426', hat: 'tricorn', mustache: true },
  boss: { skin: '#f1c19a', outfit: 'suit', color: '#4b5a78', hair: 'short', hairColor: '#5a5a66', glasses: true },
  worker: { skin: '#c98b62', outfit: 'casual', color: '#22b8a6', hair: 'short', hairColor: '#2b1d16' },
  woman: { skin: '#f0c3a0', outfit: 'dress', color: '#ff7eb6', hair: 'long', hairColor: '#6b3d22' },
  scholar: { skin: '#f3c9a3', outfit: 'robe', color: '#7a4a2a', hair: 'bald', hairColor: '#cfcfcf', beard: true },
  guest: { skin: '#e8b48c', outfit: 'coat', color: '#e85d5d', hair: 'wig', hairColor: '#d9b26a' },
  owner: { skin: '#b97a52', outfit: 'casual', color: '#ff9f43', hair: 'short', hairColor: '#1f1612', mustache: true, apron: '#2f62c9' },
  chef: { skin: '#a8704a', outfit: 'casual', color: '#ffffff', hair: 'short', hairColor: '#1f1612', hat: 'chef', apron: '#e9eef6' },
  waiter: { skin: '#c98b62', outfit: 'suit', color: '#2b2d42', hair: 'short', hairColor: '#2b1d16' },
  cashier: { skin: '#d9a07a', outfit: 'casual', color: '#5ec8ff', hair: 'long', hairColor: '#2b1d16' },
  diner: { skin: '#e0b08a', outfit: 'casual', color: '#7be08a', hair: 'short', hairColor: '#6b3d22', glasses: true },
  diner2: { skin: '#8d5a3b', outfit: 'dress', color: '#b18cff', hair: 'long', hairColor: '#1f1612' },
  // Bangladesh story cast
  chacha: { skin: '#c48a5c', outfit: 'panjabi', color: '#f4f1e6', hair: 'short', hairColor: '#d9d4c7', hat: 'tupi', beard: true, pants: '#f4f1e6' },
  rafi: { skin: '#b97a52', outfit: 'casual', color: '#2f9e8f', hair: 'short', hairColor: '#1f1612', pants: '#34416b' },
  apa: { skin: '#c48a5c', outfit: 'saree', color: '#e94f4f', color2: '#ffd23f', hair: 'long', hairColor: '#1f1612' },
  hijabi: { skin: '#d9a07a', outfit: 'dress', color: '#5b6fd6', hair: 'hijab', hairColor: '#7b4fd1' },
  bhai: { skin: '#a8704a', outfit: 'panjabi', color: '#2f62c9', hair: 'short', hairColor: '#1f1612', mustache: true, pants: '#f4f1e6' },
  boy: { skin: '#c98b62', outfit: 'casual', color: '#ff9f43', hair: 'short', hairColor: '#1f1612', pants: '#34416b' },
};
const MOODS = ['neutral', 'happy', 'grin', 'angry', 'shock', 'sad', 'smug', 'worried'];
function charSVG(c, uid) {
  const sw = 4.5, st = `stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const skin = c.skin, col = c.color, dark = shade(col, -0.25), pants = c.pants || shade(col, -0.45), hc = c.hairColor || '#3a2a22';
  let back = '', legs = '', body = '', head = '', front = '';
  back += `<ellipse cx="0" cy="0" rx="74" ry="13" fill="${INK}" opacity=".16"/>`;
  const leg = (s) => `<g class="leg${s < 0 ? 'L' : 'R'}" style="transform-origin:${s * 22}px -112px"><rect x="${s * 22 - 14}" y="-114" width="28" height="104" rx="14" fill="${pants}" ${st}/><ellipse cx="${s * 22 + s * 6}" cy="-6" rx="24" ry="13" fill="${INK}"/></g>`;
  legs = leg(-1) + leg(1);
  // hair behind head
  if (c.hair === 'wig') back += `<g fill="${hc}" ${st}>${[[-64, -250], [64, -250], [-70, -215], [70, -215], [-62, -182], [62, -182]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30"/>`).join('')}</g>`;
  if (c.hair === 'long') back += `<path d="M-60,-270 Q-72,-190 -56,-170 L56,-170 Q72,-190 60,-270 Z" fill="${hc}" ${st}/>`;
  // outfit
  const torso = `M-52,-210 Q-60,-150 -58,-100 L58,-100 Q60,-150 52,-210 Q0,-226 -52,-210 Z`;
  if (c.outfit === 'robe') {
    back += `<path d="M-58,-206 Q-110,-90 -100,-8 L100,-8 Q110,-90 58,-206 Z" fill="${dark}" ${st}/>`;
    body += `<path d="M-50,-212 Q-70,-110 -66,-10 L66,-10 Q70,-110 50,-212 Q0,-226 -50,-212 Z" fill="${col}" ${st}/>`;
    body += `<path d="M0,-214 L0,-12" stroke="#ffc43d" stroke-width="10"/><path d="M0,-214 L0,-12" stroke="${INK}" stroke-width="3" opacity=".5"/>`;
    for (let i = 0; i < 6; i++) body += `<circle cx="${-36 + (i % 2) * 70}" cy="${-170 + Math.floor(i / 2) * 55}" r="5" fill="#ffc43d"/>`;
    if (c.hat === 'crown') body += `<path d="M-62,-214 Q0,-182 62,-214 Q66,-196 58,-184 Q0,-158 -58,-184 Q-66,-196 -62,-214 Z" fill="#fff" ${st}/>` + [-40, -16, 16, 40].map(x => `<rect x="${x - 3}" y="-196" width="6" height="10" rx="2" fill="${INK}"/>`).join('');
  } else if (c.outfit === 'coat') {
    body += `<path d="M-52,-212 Q-66,-120 -64,-58 L64,-58 Q66,-120 52,-212 Q0,-228 -52,-212 Z" fill="${col}" ${st}/>`;
    body += `<path d="M0,-210 L0,-60" stroke="${INK}" stroke-width="3"/>` + [0, 1, 2, 3].map(i => `<circle cx="10" cy="${-180 + i * 32}" r="5" fill="#ffc43d" stroke="${INK}" stroke-width="2"/>`).join('');
    body += `<path d="M-20,-214 Q0,-170 20,-214 Q12,-178 0,-170 Q-12,-178 -20,-214 Z" fill="#fff" ${st}/><path d="M-60,-128 L60,-128" stroke="${dark}" stroke-width="12"/>`;
    if (c.hair === 'hijab') head = head.replace(/<circle cx="-52" cy="-262" r="12"[^>]*\/><circle cx="52" cy="-262" r="12"[^>]*\/>/, '') + `<path d="M-60,-258 Q-66,-330 0,-334 Q66,-330 60,-258 Q60,-226 40,-206 L54,-200 Q0,-180 -54,-200 L-40,-206 Q-60,-226 -60,-258 Z M-40,-262 Q-40,-226 0,-220 Q40,-226 40,-262 Q40,-300 0,-304 Q-40,-300 -40,-262 Z" fill="${hc}" fill-rule="evenodd" ${st}/>`;
  if (c.hat === 'tupi') head += `<path d="M-46,-300 Q-48,-336 0,-340 Q48,-336 46,-300 Q0,-292 -46,-300 Z" fill="#fff" ${st}/>` + [-30, -12, 6, 24].map(x => `<path d="M${x},-334 l6,8 l6,-8" fill="none" stroke="#c9c2b0" stroke-width="2.5"/>`).join('');
  if (c.hat === 'chef') head += `<path d="M-44,-300 L-44,-336 Q-70,-350 -56,-378 Q-40,-404 -12,-392 Q0,-420 24,-400 Q56,-410 62,-376 Q72,-350 44,-336 L44,-300 Z" fill="#fff" ${st}/><path d="M-44,-316 L44,-316" stroke="${INK}" stroke-width="3" opacity=".4"/>`;
  if (c.hat === 'tricorn') body += `<path d="M-50,-205 L50,-120" stroke="#fff" stroke-width="12"/>`;
  } else if (c.outfit === 'panjabi') {
    body += `<path d="M-50,-212 Q-62,-120 -60,-40 L60,-40 Q62,-120 50,-212 Q0,-226 -50,-212 Z" fill="${col}" ${st}/>`;
    body += `<path d="M0,-214 L0,-150" stroke="${INK}" stroke-width="3"/>` + [0, 1, 2].map(i => `<circle cx="5" cy="${-200 + i * 18}" r="3.5" fill="${INK}"/>`).join('') + `<path d="M-14,-216 Q0,-206 14,-216" fill="none" ${st}/>`;
  } else if (c.outfit === 'saree') {
    body += `<path d="M-46,-212 Q-52,-160 -44,-130 L-80,-10 L80,-10 L44,-130 Q52,-160 46,-212 Q0,-226 -46,-212 Z" fill="${col}" ${st}/>`;
    body += `<path d="M-80,-24 L80,-24" stroke="${c.color2 || '#ffd23f'}" stroke-width="12"/><path d="M-50,-206 L40,-130 L56,-150 L-30,-214 Z" fill="${c.color2 || '#ffd23f'}" ${st}/>`;
  } else if (c.outfit === 'suit') {
    body += `<path d="${torso}" fill="${col}" ${st}/><path d="M-18,-214 L0,-160 L18,-214 Z" fill="#fff" ${st}/><path d="M0,-200 L-8,-168 L0,-140 L8,-168 Z" fill="#e94f4f" ${st}/>`;
  } else if (c.outfit === 'dress') {
    body += `<path d="M-46,-212 Q-52,-160 -40,-140 L-90,-30 L90,-30 L40,-140 Q52,-160 46,-212 Q0,-226 -46,-212 Z" fill="${col}" ${st}/>`;
  } else {
    body += `<path d="${torso}" fill="${col}" ${st}/><path d="M-20,-216 Q0,-196 20,-216" fill="none" ${st}/>`;
  }
  if (c.apron) body += `<path d="M-34,-196 L34,-196 L44,-60 L-44,-60 Z" fill="${c.apron}" ${st}/><path d="M-52,-150 L52,-150" stroke="${INK}" stroke-width="4"/>`;
  const arm = (s) => `<g class="arm${s < 0 ? 'L' : 'R'}" style="transform-origin:${s * 50}px -200px"><rect x="${s * 50 - 13}" y="-204" width="26" height="96" rx="13" fill="${c.outfit === 'robe' ? col : col}" ${st}/><circle cx="${s * 50}" cy="-104" r="14" fill="${skin}" ${st}/></g>`;
  body += arm(-1) + arm(1);
  // head
  head += `<rect x="-13" y="-232" width="26" height="24" fill="${skin}" ${st}/>`;
  head += `<circle cx="-52" cy="-262" r="12" fill="${skin}" ${st}/><circle cx="52" cy="-262" r="12" fill="${skin}" ${st}/>`;
  head += `<circle cx="0" cy="-266" r="54" fill="${skin}" ${st}/>`;
  head += `<circle cx="-32" cy="-246" r="9" fill="#ff8a8a" opacity=".35"/><circle cx="32" cy="-246" r="9" fill="#ff8a8a" opacity=".35"/>`;
  head += `<g class="eyes" style="transform-origin:0px -266px"><ellipse cx="-19" cy="-266" rx="10" ry="12.5" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse cx="19" cy="-266" rx="10" ry="12.5" fill="#fff" stroke="${INK}" stroke-width="3"/><g class="pupils"><circle cx="-18" cy="-264" r="5.5" fill="${INK}"/><circle cx="20" cy="-264" r="5.5" fill="${INK}"/></g></g>`;
  if (c.glasses) head += `<g fill="none" stroke="${INK}" stroke-width="4"><circle cx="-19" cy="-266" r="17"/><circle cx="19" cy="-266" r="17"/><path d="M-2,-268 L2,-268"/></g>`;
  head += `<path d="M-3,-252 q4,6 8,0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  const brow = { neutral: ['M-30,-285 Q-19,-291 -8,-285', 'M8,-285 Q19,-291 30,-285'], happy: ['M-30,-288 Q-19,-295 -8,-288', 'M8,-288 Q19,-295 30,-288'], grin: ['M-30,-289 Q-19,-296 -8,-289', 'M8,-289 Q19,-296 30,-289'],
    angry: ['M-31,-292 L-8,-280', 'M31,-292 L8,-280'], shock: ['M-30,-296 Q-19,-304 -8,-296', 'M8,-296 Q19,-304 30,-296'], sad: ['M-31,-282 L-8,-291', 'M31,-282 L8,-291'],
    smug: ['M-30,-283 L-8,-284', 'M8,-292 Q19,-297 30,-290'], worried: ['M-31,-283 Q-20,-292 -8,-292', 'M31,-283 Q20,-292 8,-292'] };
  const mouth = { neutral: `<path d="M-11,-235 Q0,-230 11,-235" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
    happy: `<path d="M-17,-238 Q0,-221 17,-238" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
    grin: `<path d="M-20,-240 Q0,-212 20,-240 Z" fill="#7a2235" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-15,-239 L15,-239 L13,-233 L-13,-233 Z" fill="#fff"/>`,
    angry: `<path d="M-15,-228 Q0,-240 15,-228" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
    shock: `<ellipse cx="0" cy="-232" rx="10" ry="14" fill="#7a2235" stroke="${INK}" stroke-width="4"/>`,
    sad: `<path d="M-14,-227 Q0,-238 14,-227" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
    smug: `<path d="M-14,-235 Q4,-229 17,-241" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
    worried: `<path d="M-15,-232 q7.5,-6 15,0 q7.5,6 15,0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" transform="translate(-7,0)"/>`,
    open: `<ellipse cx="0" cy="-234" rx="11" ry="9" fill="#7a2235" stroke="${INK}" stroke-width="4"/>` };
  head += MOODS.map(m => `<g class="brow-${m}" style="display:none">${brow[m].map(d => `<path d="${d}" fill="none" stroke="${shade(hc, -0.2)}" stroke-width="5.5" stroke-linecap="round"/>`).join('')}</g>`).join('');
  head += Object.keys(mouth).map(m => `<g class="mouth-${m}" style="display:none">${mouth[m]}</g>`).join('');
  if (c.mustache) head += `<path d="M-1,-244 q-10,-6 -20,0 q-6,4 -12,0 q6,10 18,7 q8,-2 14,-5 q6,3 14,5 q12,3 18,-7 q-6,4 -12,0 q-10,-6 -20,0 Z" fill="${hc}" stroke="${INK}" stroke-width="2.5"/>`;
  if (c.beard) head += `<path d="M-46,-258 Q-46,-196 0,-192 Q46,-196 46,-258 Q30,-226 0,-224 Q-30,-226 -46,-258 Z" fill="${hc}" ${st}/>`;
  // hair front
  if (c.hair === 'short' || c.hair === 'long') head += `<path d="M-55,-262 Q-60,-330 0,-326 Q60,-330 55,-262 Q46,-296 10,-300 Q-20,-284 -55,-262 Z" fill="${hc}" ${st}/>`;
  if (c.hair === 'wig') head += `<g fill="${hc}" ${st}>${[[-40, -306], [-12, -320], [18, -320], [44, -304], [-56, -276], [56, -276]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24"/>`).join('')}</g>`;
  if (c.hair === 'bald') head += `<path d="M-54,-268 q-6,-22 8,-32 M54,-268 q6,-22 -8,-32" stroke="${hc}" stroke-width="12" stroke-linecap="round" fill="none"/>`;
  if (c.hat === 'crown') head += `<path d="M-40,-316 L-46,-366 L-22,-338 L0,-378 L22,-338 L46,-366 L40,-316 Q0,-306 -40,-316 Z" fill="#ffc43d" ${st}/><circle cx="0" cy="-334" r="7" fill="#e94f4f" stroke="${INK}" stroke-width="2.5"/><circle cx="-28" cy="-330" r="5" fill="#5ec8ff"/><circle cx="28" cy="-330" r="5" fill="#5ec8ff"/>`;
  if (c.hat === 'tricorn') head += `<path d="M-84,-304 Q0,-280 84,-304 Q60,-350 0,-360 Q-60,-350 -84,-304 Z" fill="#2a2a3a" ${st}/><path d="M-70,-306 Q0,-288 70,-306" fill="none" stroke="#ffc43d" stroke-width="5"/><path d="M30,-350 q40,-40 70,-30 q-30,10 -60,40" fill="#fff" ${st}/>`;
  return `<svg viewBox="-210 -440 420 460" xmlns="http://www.w3.org/2000/svg"><g class="flip"><g class="body">${back}${legs}${body}<g class="head" style="transform-origin:0px -230px">${head}</g>${front}</g></g></svg>`;
}

// ------------------------------------------------------------------ kit
export async function createKit(o) {
  const W = o.width, H = o.height, D = o.duration;
  const frame = document.getElementById('frame'); frame.classList.add('toon'); if (o.lang === 'bn') frame.classList.add('bn'); if (o.look && o.look !== 'sunny') frame.classList.add('look-' + o.look);   // art direction, see toon.css LOOKS
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/engine/toon.css'; document.head.appendChild(css);
  await new Promise(r => { css.onload = r; css.onerror = r; });
  frame.style.setProperty('--W', W + 'px'); frame.style.setProperty('--H', H + 'px'); frame.style.setProperty('--bg1', '#fff8ec');
  await Promise.all(['500', '600', '700'].map(w => document.fonts.load(`${w} 40px Fredoka`).catch(() => null)).concat([document.fonts.load('800 40px Nunito').catch(() => null)], ['500', '600', '700'].map(w => document.fonts.load(`${w} 40px 'Hind Siliguri'`, 'আমি').catch(() => null))));
  await loadIcons(); await document.fonts.ready;

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  let seed = 1 + (o.sceneIndex || 0) * 7919; const rand = () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
  const frameFns = []; const sfx = []; window.__sfx = sfx;
  const ui = document.getElementById('ui');
  const shotsRoot = document.createElement('div'); shotsRoot.style.cssText = 'position:absolute;inset:0'; frame.insertBefore(shotsRoot, ui);
  const flashEl = document.createElement('div'); flashEl.className = 't-flash'; frame.appendChild(flashEl);
  // paper grain texture + soft vignette
  const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'); const id = gx.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = 200 + rand() * 55; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  gx.putImageData(id, 0, 0);
  const grain = document.createElement('div'); grain.className = 't-grain'; grain.style.backgroundImage = `url(${gc.toDataURL()})`; frame.appendChild(grain);
  const vig = document.createElement('div'); vig.className = 't-vig'; frame.appendChild(vig);
  const ht = document.createElement('div'); ht.className = 't-halftone'; frame.appendChild(ht);

  let cur = null; const shots = []; let uid = 0;
  // outer box centred on (x, y); the inner element is what gets animated
  const place = (inner, x, y, parent) => { const o2 = document.createElement('div'); o2.className = 't-pos'; o2.style.left = x + 'px'; o2.style.top = y + 'px'; o2.appendChild(inner); parent.appendChild(o2); return o2; };
  const px = (v, S) => (v <= 1.5 ? v * S : v);

  const k = {
    gsap, tl, W, H, duration: D, cues: o.cues, rand, INK, PAL, CAST, E, track,
    color: i => PAL[((i % PAL.length) + PAL.length) % PAL.length],
    // music-driven videos: k.beats = this scene's beat times; k.beat(i) = the i-th beat (falls back to a 120 bpm grid)
    beats: o.beats || [], beat(i, off = 0) { const b = o.beats || []; return (i < b.length ? b[i] : (b.length ? b[b.length - 1] + (i - b.length + 1) * (b.length > 1 ? b[1] - b[0] : 0.5) : i * 0.5)) + off; },
    cue(i, off = 0) { const c = o.cues[Math.max(0, Math.min(o.cues.length - 1, i))]; return (i >= o.cues.length ? D - 0.6 : c.start) + off; },
    cueEnd(i, off = 0) { const c = o.cues[Math.max(0, Math.min(o.cues.length - 1, i))]; return c.end + off; },
    // time of the first occurrence of `word` in cue i (estimated by character position)
    word(i, w, off = 0) { const c = o.cues[i]; const at = c.text.toLowerCase().indexOf(w.toLowerCase()); const p = at < 0 ? 0 : at / c.text.length; return c.start + (c.end - c.start) * p + off; },
    onFrame(fn) { frameFns.push(fn); },
    sfx(at, type, vol = 1) { sfx.push({ t: +at.toFixed(3), type, vol }); },

    // ===== shots =====
    shot(from, to, { bg = null, trans = 'cut', push = 0.06, focus = null, zoom = 1 } = {}, build) {
      if (to == null || to > D) to = D;
      const el = document.createElement('div'); el.className = 't-shot'; shotsRoot.appendChild(el);
      const stage = document.createElement('div'); stage.className = 't-stage'; el.appendChild(stage);
      const screen = document.createElement('div'); screen.className = 't-screen'; el.appendChild(screen);
      const cam = { z: track(zoom), x: track(focus ? focus[0] : W / 2), y: track(focus ? focus[1] : H / 2), shake: [] };
      const S = { el, stage, screen, from, to, visTo: to, cam, push, trans, z: shots.length };
      const tdur = { slide: 0.45, iris: 0.6, wipe: 0.45, zoom: 0.45 }[trans] || 0;
      for (const P of shots) if (P.to >= from - 0.05 && P.from < from) P.visTo = Math.max(P.visTo, from + tdur);
      shots.push(S); el.style.zIndex = 1 + shots.length;
      const prev = cur; cur = S;
      if (bg) k.bg(bg.name || bg, bg);
      if (build) build(S);
      cur = prev || S;
      // transitions in
      const T = 0.45;
      if (trans === 'slide') { tl.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: T, ease: 'power3.inOut', immediateRender: false }, from); k.sfx(from, 'whoosh'); }
      else if (trans === 'iris') { tl.fromTo(el, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.6, ease: 'power2.inOut', immediateRender: false }, from); k.sfx(from, 'whoosh'); }
      else if (trans === 'wipe') { tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: T, ease: 'power3.inOut', immediateRender: false }, from); k.sfx(from, 'swoosh'); }
      else if (trans === 'zoom') { tl.fromTo(el, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: T, ease: 'power3.out', immediateRender: false }, from); k.sfx(from, 'whoosh', 0.7); }
      else if (trans === 'pop') { tl.fromTo(el, { scale: 1.06 }, { scale: 1, duration: 0.35, ease: 'power2.out', immediateRender: false }, from); }
      return S;
    },
    use(S) { cur = S; return S; },
    cam(at, { zoom, x, y, dur = 1.2, ease = 'inOut' } = {}, S = cur) {
      if (zoom != null) S.cam.z.to(at, zoom, dur, ease); if (x != null) S.cam.x.to(at, px(x, W), dur, ease); if (y != null) S.cam.y.to(at, px(y, H), dur, ease);
    },
    cut(at, opts = {}) { return k.cam(at, { ...opts, dur: 0.0001, ease: 'lin' }); },
    shake(at, { amp = 16, dur = 0.45 } = {}, S = cur) { S.cam.shake.push([at, at + dur, amp]); },
    flash(at, { color = '#fff', dur = 0.35, peak = 0.9 } = {}) { tl.fromTo(flashEl, { opacity: peak, background: color }, { opacity: 0, duration: dur, ease: 'power2.out', immediateRender: false }, at); },

    // ===== background =====
    bg(name, opts = {}) {
      const f = BG[name]; if (!f) throw new Error('unknown bg ' + name);
      const wrap = document.createElement('div'); wrap.className = 't-abs'; const u = 'g' + (++uid) + '_';
      wrap.innerHTML = f(opts, rand).replace(/id="/g, 'id="' + u).replace(/url\(#/g, 'url(#' + u); cur.stage.appendChild(wrap);
      const svg = wrap.firstElementChild; const S = cur;
      const st = svg.querySelector('.steam'), tw = [...svg.querySelectorAll('.tw')], fl = [...svg.querySelectorAll('.flame')], cl = [...svg.querySelectorAll('.cloud')], sp = svg.querySelector('.spin'), jets = svg.querySelector('.jets');
      const cl0 = cl.map(c => c.getAttribute('transform'));
      frameFns.push(t => {
        if (t < S.from || t > S.to) return;
        tw.forEach(s => s.setAttribute('opacity', (0.45 + 0.55 * Math.abs(Math.sin(t * 1.7 + +s.dataset.p))).toFixed(2)));
        fl.forEach(s => s.setAttribute('ry', (12 + 3 * Math.sin(t * 13 + +s.dataset.p * 2)).toFixed(1)));
        cl.forEach((c, i) => c.setAttribute('transform', `translate(${(t * (14 + i * 5)).toFixed(1)},0) ` + cl0[i]));
        if (sp) sp.style.transform = `rotate(${(t * 6).toFixed(2)}deg)`;
        if (jets) jets.setAttribute('opacity', (0.75 + 0.25 * Math.sin(t * 9)).toFixed(2));
        if (st) { st.setAttribute('transform', `translate(0,${(-((t * 40) % 40)).toFixed(1)})`); st.setAttribute('opacity', (0.5 + 0.3 * Math.sin(t * 2)).toFixed(2)); }
      });
      return svg;
    },

    // ===== characters =====
    char(spec, { x = 0.5, y = 0.86, scale = 1, face = 1, mood = 'neutral', at = null, enter = 'pop', name = null } = {}) {
      const c = typeof spec === 'string' ? CAST[spec] : spec;
      const S = cur; const el = document.createElement('div'); el.className = 't-char'; el.innerHTML = charSVG(c); S.stage.appendChild(el);
      const q = s => el.querySelector(s);
      const parts = { flip: q('.flip'), body: q('.body'), head: q('.head'), eyes: q('.eyes'), pupils: q('.pupils'), armL: q('.armL'), armR: q('.armR'), legL: q('.legL'), legR: q('.legR') };
      const brows = Object.fromEntries(MOODS.map(m => [m, q('.brow-' + m)])), mouths = Object.fromEntries([...MOODS, 'open'].map(m => [m, q('.mouth-' + m)]));
      const X = track(px(x, W)), Y = track(px(y, H)), SC = track(at == null ? scale : 0), FACE = track(face), aL = track(8), aR = track(8), LOOK = track(0), TILT = track(0);
      const moods = [[-1, mood]], talks = [], walks = [], waves = [], hops = [], shakes = [];
      const sd = rand() * 10;
      const C = {
        el, spec: c,
        get x() { return X.get(1e9); },
        enter(at2, how = 'pop', { dur = 1.6, from } = {}) {
          if (how === 'pop') { SC.set(-1, 0).to(at2, scale, 0.55, 'back'); k.sfx(at2, 'pop'); }
          else { const tx = X.get(at2); const fx = from ?? (how === 'left' ? -220 : W + 220); SC.set(-1, scale); X.set(-1, fx).to(at2, tx, dur, 'out'); walks.push([at2, at2 + dur]); FACE.set(at2 - 0.01, how === 'left' ? 1 : -1); FACE.set(at2 + dur, face); }
          return C;
        },
        exit(at2, how = 'pop', { dur = 1.2 } = {}) {
          if (how === 'pop') { SC.to(at2, 0, 0.35, 'in'); k.sfx(at2, 'pop', 0.6); }
          else { X.to(at2, how === 'left' ? -260 : W + 260, dur, 'in'); walks.push([at2, at2 + dur]); FACE.set(at2, how === 'left' ? -1 : 1); }
          return C;
        },
        walk(at2, toX, dur = 1.4) { const fx = X.get(at2); FACE.set(at2, px(toX, W) > fx ? 1 : -1); X.to(at2, px(toX, W), dur, 'inOut'); walks.push([at2, at2 + dur]); return C; },
        move(at2, { x: nx, y: ny, scale: ns, dur = 0.8, ease = 'inOut' } = {}) { if (nx != null) X.to(at2, px(nx, W), dur, ease); if (ny != null) Y.to(at2, px(ny, H), dur, ease); if (ns != null) SC.to(at2, ns, dur, ease); return C; },
        face(at2, f) { FACE.to(at2, f, 0.18, 'inOut'); return C; },
        mood(at2, m) { moods.push([at2, m]); moods.sort((a, b) => a[0] - b[0]); return C; },
        talk(from, to) { talks.push([from, to]); return C; },
        arms(at2, L, R = L, dur = 0.35) { const P = { down: 8, hip: 40, out: 70, point: 95, wave: 150, up: 140, present: 55 }; aL.to(at2, P[L] ?? L, dur, 'back'); aR.to(at2, P[R] ?? R, dur, 'back'); return C; },
        wave(at2, dur = 1.6, side = 'R') { (side === 'R' ? aR : aL).to(at2, 150, 0.3, 'back').to(at2 + dur, 8, 0.4); waves.push([at2 + 0.2, at2 + dur, side]); return C; },
        point(at2, dur = 1.6, side = 'R') { (side === 'R' ? aR : aL).to(at2, 95, 0.3, 'back'); if (dur) (side === 'R' ? aR : aL).to(at2 + dur, 8, 0.4); return C; },
        cheer(at2, dur = 1.6) { aL.to(at2, 138, 0.3, 'back').to(at2 + dur, 8, 0.4); aR.to(at2, 138, 0.3, 'back').to(at2 + dur, 8, 0.4); hops.push([at2, at2 + dur, 2.2, 34]); C.mood(at2, 'grin'); return C; },
        jump(at2, h = 70) { hops.push([at2, at2 + 0.55, 0.9, h]); k.sfx(at2, 'boing', 0.5); return C; },
        shake(at2, dur = 0.6) { shakes.push([at2, at2 + dur]); return C; },
        look(at2, dir) { LOOK.to(at2, dir, 0.2); return C; },
        tilt(at2, deg, dur = 0.4) { TILT.to(at2, deg, dur, 'back'); return C; },
        scaleTo(at2, s, dur = 0.6, ease = 'back') { SC.to(at2, s, dur, ease); return C; },
        say(at2, text, { out = null, dy = -470, dx = 0, size = 40 } = {}) {
          const b = document.createElement('div'); b.className = 't-bubble'; b.style.fontSize = size + 'px'; b.innerHTML = text; S.stage.appendChild(b);
          frameFns.push(t => { const s = SC.get(t); b.style.left = (X.get(t) + dx * s) + 'px'; b.style.top = (Y.get(t) + dy * s) + 'px'; });
          tl.fromTo(b, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2.2)', transformOrigin: '50% 100%' }, at2); k.sfx(at2, 'pop', 0.6);
          if (out != null) tl.to(b, { opacity: 0, scale: 0.6, duration: 0.25, ease: 'power2.in' }, out);
          return b;
        },
        glow(at2, { color = '#ffd23f', size = 520, out = null, to = null, dur = 1.2 } = {}) {
          const g = document.createElement('div'); g.className = 't-glow'; g.style.background = `radial-gradient(circle, ${color} 0%, ${color}aa 30%, ${color}00 70%)`; S.stage.insertBefore(g, el);
          const R = track(0).to(at2, size, dur, 'out'); if (to) to.forEach(([t2, s2]) => R.to(t2, s2, 0.9, 'inOut')); if (out != null) R.to(out, 0, 0.6, 'in');
          frameFns.push(t => { const r = R.get(t) * (1 + 0.04 * Math.sin(t * 3)); const s = SC.get(t); g.style.width = g.style.height = r + 'px'; g.style.left = X.get(t) + 'px'; g.style.top = (Y.get(t) - 200 * s) + 'px'; });
          k.sfx(at2, 'shimmer', 0.6); return R;
        },
      };
      if (at != null) C.enter(at, enter);
      frameFns.push(t => {
        const s = SC.get(t); let hop = 0; const h = within(hops, t);
        if (h) { const p = (t - h[0]) / (h[1] - h[0]); hop = Math.abs(Math.sin(p * Math.PI * h[2])) * h[3] * (1 - p * 0.3); }
        const w = within(walks, t); const wp = w ? (t - w[0]) * Math.PI * 3.2 : 0;
        let sx = 0; const sk = within(shakes, t); if (sk) sx = Math.sin(t * 70) * 6;
        const bob = w ? Math.abs(Math.sin(wp)) * 10 : 0;
        el.style.transform = `translate(${(X.get(t) + sx).toFixed(1)}px,${(Y.get(t) - hop - bob).toFixed(1)}px) scale(${Math.max(0.0001, s).toFixed(4)})`;
        el.style.display = s < 0.002 ? 'none' : '';
        parts.flip.setAttribute('transform', `scale(${FACE.get(t).toFixed(3)},1)`);
        const br = 1 + 0.012 * Math.sin((t + sd) * 2.4);
        parts.body.setAttribute('transform', `translate(0,${(-(br - 1) * 200).toFixed(2)}) scale(1,${br.toFixed(4)}) rotate(${(w ? Math.sin(wp) * 2 : Math.sin((t + sd) * 0.9) * 1.2).toFixed(2)})`);
        parts.legL.style.transform = `rotate(${(w ? Math.sin(wp) * 24 : 0).toFixed(1)}deg)`; parts.legR.style.transform = `rotate(${(w ? -Math.sin(wp) * 24 : 0).toFixed(1)}deg)`;
        let L = aL.get(t), R = aR.get(t); const wv = within(waves, t);
        if (wv) { const o2 = Math.sin((t - wv[0]) * 14) * 22; if (wv[2] === 'R') R += o2; else L += o2; }
        if (w) { L += Math.sin(wp) * 18; R -= Math.sin(wp) * 18; }
        parts.armL.style.transform = `rotate(${L.toFixed(1)}deg)`; parts.armR.style.transform = `rotate(${(-R).toFixed(1)}deg)`;
        parts.head.style.transform = `rotate(${(TILT.get(t) + Math.sin((t + sd) * 1.3) * 2).toFixed(2)}deg)`;
        const blink = ((t + sd) % 3.7) < 0.12; parts.eyes.style.transform = `scaleY(${blink ? 0.12 : 1})`;
        parts.pupils.setAttribute('transform', `translate(${(LOOK.get(t) * 4).toFixed(1)},0)`);
        let m = mood; for (const [tt, mm] of moods) if (t >= tt) m = mm;
        const tk = within(talks, t); const open = tk && (Math.sin((t - tk[0]) * 19) + Math.sin((t - tk[0]) * 7.3)) > 0.2;
        for (const mm of MOODS) brows[mm].style.display = mm === m ? '' : 'none';
        for (const mm in mouths) mouths[mm].style.display = (open ? mm === 'open' : mm === m) ? '' : 'none';
      });
      return C;
    },

    // ===== props (Fluent Emoji) =====
    prop(name, { x = 0.5, y = 0.5, size = 180, at = 0.3, out = null, anim = 'pop', float = 0.6, rot = 0, set = 'flat', spin = 0, screen = false } = {}) {
      const S = cur; const d = document.createElement('div'); d.className = 't-prop'; d.innerHTML = iconSVG(name, set);
      d.style.cssText += `width:${size}px;height:${size}px;left:${px(x, W) - size / 2}px;top:${px(y, H) - size / 2}px`;
      (screen ? S.screen : S.stage).appendChild(d);
      const inner = d.firstElementChild; const sd = rand() * 6;
      if (anim === 'pop') { tl.fromTo(d, { scale: 0, rotation: rot - 25 }, { scale: 1, rotation: rot, duration: 0.55, ease: 'back.out(2.4)', immediateRender: true }, at); k.sfx(at, 'pop'); }
      else if (anim === 'drop') { tl.fromTo(d, { y: -H, rotation: rot }, { y: 0, duration: 0.6, ease: 'bounce.out', immediateRender: true }, at); k.sfx(at + 0.35, 'thud'); }
      else if (anim === 'slide') { tl.fromTo(d, { x: px(x, W) < W / 2 ? -W / 2 : W / 2, rotation: rot }, { x: 0, duration: 0.6, ease: 'power3.out', immediateRender: true }, at); k.sfx(at, 'whoosh', 0.6); }
      else d.style.transform = `rotate(${rot}deg)`;
      if (float || spin) frameFns.push(t => { inner.style.transform = `translateY(${(Math.sin((t + sd) * 2.2) * 9 * float).toFixed(1)}px) rotate(${(Math.sin((t + sd) * 1.6) * 4 * float + spin * t * 60).toFixed(1)}deg)`; });
      if (out != null) { tl.to(d, { scale: 0, duration: 0.3, ease: 'back.in(2)' }, out); }
      return d;
    },
    icon(name, set = 'flat') { return iconSVG(name, set); },

    // ===== text =====
    // *word* = yellow highlight, *r:word* red, *b:word* blue, *g:word* green; '|' = line break
    big(text, { at = 0.3, out = null, x = 0.5, y = 0.42, size = 120, color = '#fff', anim = 'words', rot = 0, stagger = 0.09, screen = true } = {}) {
      const S = cur; const b = document.createElement('div'); b.className = 't-big';
      const html = text.split('|').map(line => {
        const out = []; const re = /\*(?:([rbg]):)?([^*]+)\*([.,!?:]*)|(\S+)/g; let m;
        while ((m = re.exec(line))) { if (m[4]) out.push(`<span class="w">${m[4]}</span>`); else m[2].split(' ').forEach((w, i, a) => out.push(`<span class="w"><em class="${m[1] || ''}">${w}</em>${i === a.length - 1 ? m[3] : ''}</span>`)); }
        return out.join('');
      }).join('<br>');
      b.innerHTML = html; b.style.cssText += `font-size:${size}px;color:${color};transform:rotate(${rot}deg)`;
      const box = place(b, px(x, W), px(y, H), screen ? S.screen : S.stage);
      const ws = b.querySelectorAll('.w');
      if (anim === 'words') ws.forEach((w, i) => { tl.fromTo(w, { scale: 0, rotation: -12, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.42, ease: 'back.out(2.6)', immediateRender: true }, at + i * stagger); if (i % 2 === 0) k.sfx(at + i * stagger, 'tick', 0.45); });
      else if (anim === 'slam') { tl.fromTo(b, { scale: 2.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: 'power4.in', immediateRender: true }, at); k.sfx(at + 0.2, 'thud'); k.shake(at + 0.2, { amp: 12, dur: 0.3 }, S); }
      else tl.fromTo(b, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, immediateRender: true }, at);
      if (out != null) tl.to(box, { opacity: 0, duration: 0.25, ease: 'power2.in' }, out);
      return b;
    },
    sticker(text, { at = 0.3, out = null, x = 0.5, y = 0.15, size = 40, bg = '#fff', color = INK, rot = -3, icon = null, screen = true } = {}) {
      const S = cur; const s = document.createElement('div'); s.className = 't-sticker';
      s.innerHTML = (icon ? iconSVG(icon) : '') + `<span>${text}</span>`;
      s.style.cssText += `font-size:${size}px;background:${bg};color:${color}`;
      place(s, px(x, W), px(y, H), screen ? S.screen : S.stage);
      tl.fromTo(s, { scale: 0, rotation: rot - 14 }, { scale: 1, rotation: rot, duration: 0.5, ease: 'back.out(2.4)', immediateRender: true }, at); k.sfx(at, 'pop', 0.7);
      if (out != null) tl.to(s, { scale: 0, duration: 0.25, ease: 'back.in(2)' }, out);
      return s;
    },
    stamp(text, { at = 0.3, out = null, x = 0.5, y = 0.45, size = 150, color = '#e63946', rot = -10 } = {}) {
      const S = cur; const s = document.createElement('div'); s.className = 't-stamp'; s.textContent = text;
      s.style.cssText += `font-size:${size}px;color:${color}`; place(s, px(x, W), px(y, H), S.screen);
      tl.fromTo(s, { scale: 3, opacity: 0, rotation: rot }, { scale: 1, opacity: 1, rotation: rot, duration: 0.2, ease: 'power4.in', immediateRender: true }, at);
      k.sfx(at + 0.19, 'stamp'); k.shake(at + 0.19, { amp: 18, dur: 0.35 }, S);
      if (out != null) tl.to(s, { opacity: 0, duration: 0.25 }, out);
      return s;
    },
    card(html, { at = 0.3, out = null, x = 0.5, y = 0.45, w = 900, size = 44, rot = 0, screen = true } = {}) {
      const S = cur; const c = document.createElement('div'); c.className = 't-card'; c.innerHTML = html;
      c.style.cssText += `width:${w}px;font-size:${size}px`; place(c, px(x, W), px(y, H), screen ? S.screen : S.stage);
      tl.fromTo(c, { scale: 0.3, opacity: 0, rotation: rot - 8 }, { scale: 1, opacity: 1, rotation: rot, duration: 0.55, ease: 'back.out(2)', immediateRender: true }, at); k.sfx(at, 'pop');
      if (out != null) tl.to(c, { scale: 0.5, opacity: 0, duration: 0.25, ease: 'power2.in' }, out);
      return c;
    },

    // device mock-up: phone / tablet / monitor showing HTML UI
    device(html, { kind = 'phone', at = 0.3, out = null, x = 0.5, y = 0.5, w = null, rot = 0, screen = true, size = 30 } = {}) {
      const S = cur; const W2 = w || { phone: 380, tablet: 820, monitor: 960 }[kind];
      const d = document.createElement('div'); d.className = 't-device t-' + kind; d.style.width = W2 + 'px'; d.style.fontSize = size + 'px';
      d.innerHTML = `<div class="t-scr">${html}</div>` + (kind === 'monitor' ? '<i class="t-stand"></i>' : '');
      place(d, px(x, W), px(y, H), screen ? S.screen : S.stage);
      tl.fromTo(d, { y: 260, opacity: 0, rotation: rot - 6, scale: 0.85 }, { y: 0, opacity: 1, rotation: rot, scale: 1, duration: 0.6, ease: 'back.out(1.6)', immediateRender: true }, at); k.sfx(at, 'whoosh', 0.5);
      if (out != null) tl.to(d, { y: 200, opacity: 0, duration: 0.3, ease: 'power2.in' }, out);
      return d;
    },
    // ledger / hisab card: rows = [[label, value, 'good'|'bad'|'']]
    ledger(title, rows, { at = 0.3, out = null, x = 0.5, y = 0.5, w = 760, size = 46, rot = -1, stagger = 0.35, screen = true } = {}) {
      const S = cur; const d = document.createElement('div'); d.className = 't-ledger'; d.style.width = w + 'px'; d.style.fontSize = size + 'px';
      d.innerHTML = `<h3>${title}</h3>` + rows.map(([l, v, c]) => `<div class="r ${c || ''}"><span>${l}</span><b>${v}</b></div>`).join('');
      place(d, px(x, W), px(y, H), screen ? S.screen : S.stage);
      tl.fromTo(d, { scale: 0.3, opacity: 0, rotation: rot - 8 }, { scale: 1, opacity: 1, rotation: rot, duration: 0.5, ease: 'back.out(2)', immediateRender: true }, at); k.sfx(at, 'pop');
      d.querySelectorAll('.r').forEach((r, i) => { tl.fromTo(r, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.3, immediateRender: true }, at + 0.3 + i * stagger); k.sfx(at + 0.3 + i * stagger, 'tick', 0.5); });
      if (out != null) tl.to(d, { scale: 0.5, opacity: 0, duration: 0.25 }, out);
      return d;
    },
    // ===== effects =====
    fireworks(at, { x = 0.5, y = 0.3, color = null, n = 48, r = 300, fromY = null, width = 9 } = {}) {
      const S = cur; const cx = px(x, W), cy = px(y, H), col = color || PAL[Math.floor(rand() * PAL.length)];
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 't-abs'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.style.overflow = 'visible'; S.stage.appendChild(svg);
      const rocket = document.createElementNS(svg.namespaceURI, 'line'); rocket.setAttribute('stroke', '#fff7c2'); rocket.setAttribute('stroke-width', 6); rocket.setAttribute('stroke-linecap', 'round'); svg.appendChild(rocket);
      const ps = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + rand() * 0.2, sp = 0.75 + rand() * 0.35; const l = document.createElementNS(svg.namespaceURI, 'line'); l.setAttribute('stroke', i % 3 ? col : '#fff'); l.setAttribute('stroke-width', width); l.setAttribute('stroke-linecap', 'round'); svg.appendChild(l); return { a, sp, l }; });
      const y0 = fromY != null ? px(fromY, H) : H + 40, rise = 0.55;
      frameFns.push(t => {
        const tr = t - (at - rise);
        if (tr < 0 || tr > rise) rocket.setAttribute('opacity', 0); else { const p = E.out(tr / rise); const yy = y0 + (cy - y0) * p; rocket.setAttribute('opacity', 1); rocket.setAttribute('x1', cx); rocket.setAttribute('x2', cx); rocket.setAttribute('y1', yy); rocket.setAttribute('y2', yy + 60); }
        const p = (t - at) / 1.7;
        for (const q of ps) {
          if (p < 0 || p > 1) { q.l.setAttribute('opacity', 0); continue; }
          const d = E.out(Math.min(1, p * 1.4)) * r * q.sp, d2 = Math.max(0, d - 34 * (1 - p)), g = p * p * 90;
          q.l.setAttribute('x1', cx + Math.cos(q.a) * d2); q.l.setAttribute('y1', cy + Math.sin(q.a) * d2 + g); q.l.setAttribute('x2', cx + Math.cos(q.a) * d); q.l.setAttribute('y2', cy + Math.sin(q.a) * d + g);
          q.l.setAttribute('opacity', (1 - p).toFixed(2));
        }
      });
      k.sfx(at, 'boom', 0.8);
    },
    confetti(at, { n = 90, dur = 3.2, y0 = -60 } = {}) {
      const S = cur; const box = document.createElement('div'); box.className = 't-abs'; box.style.width = W + 'px'; box.style.height = H + 'px'; S.screen.appendChild(box);
      const ps = Array.from({ length: n }, () => { const d = document.createElement('i'); d.style.cssText = `position:absolute;width:${14 + rand() * 12}px;height:${8 + rand() * 8}px;background:${PAL[Math.floor(rand() * PAL.length)]};border:2px solid ${INK};border-radius:3px`; box.appendChild(d); return { d, x: rand() * W, v: 260 + rand() * 380, w: (rand() - 0.5) * 8, r: rand() * 360, s: rand() * 2 }; });
      frameFns.push(t => { const tt = t - at; for (const q of ps) { if (tt < 0 || tt > dur + 1) { q.d.style.display = 'none'; continue; } q.d.style.display = ''; q.d.style.transform = `translate(${q.x + Math.sin(tt * 2 + q.s) * 40}px,${y0 + q.v * tt}px) rotate(${q.r + tt * 300 * q.w}deg)`; } });
      k.sfx(at, 'confetti');
    },
    rays(at, { x = 0.5, y = 0.5, color = '#ffd23f', size = 1400, out = null, n = 16, behind = true } = {}) {
      const S = cur; const cx = px(x, W), cy = px(y, H);
      let p = ''; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = a0 + Math.PI / n; p += `<path d="M0,0 L${Math.cos(a0) * size},${Math.sin(a0) * size} L${Math.cos(a1) * size},${Math.sin(a1) * size} Z"/>`; }
      const d = document.createElement('div'); d.className = 't-abs'; d.innerHTML = `<svg width="${size * 2}" height="${size * 2}" viewBox="${-size} ${-size} ${size * 2} ${size * 2}" style="position:absolute;left:${cx - size}px;top:${cy - size}px"><defs><radialGradient id="rf${++uid}"><stop offset="0" stop-color="${color}" stop-opacity=".9"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><g fill="url(#rf${uid})">${p}</g></svg>`;
      behind ? S.stage.insertBefore(d, S.stage.children[1] || null) : S.stage.appendChild(d);
      const g = d.querySelector('g'); tl.fromTo(d, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.6, transformOrigin: `${cx}px ${cy}px`, immediateRender: true }, at);
      frameFns.push(t => g.setAttribute('transform', `rotate(${(t * 12).toFixed(2)})`));
      if (out != null) tl.to(d, { opacity: 0, duration: 0.4 }, out);
      return d;
    },
    // draw a hand-drawn style arrow from a to b
    arrow(at, a, b, { color = INK, width = 10, out = null, bend = 0.2 } = {}) {
      const S = cur; const [x1, y1] = [px(a[0], W), px(a[1], H)], [x2, y2] = [px(b[0], W), px(b[1], H)];
      const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
      const ang = Math.atan2(y2 - my, x2 - mx), hl = 34;
      const d = document.createElement('div'); d.className = 't-abs';
      d.innerHTML = `<svg width="${W}" height="${H}" style="overflow:visible"><path class="ln" d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/><path class="hd" d="M${x2 - Math.cos(ang - 0.5) * hl},${y2 - Math.sin(ang - 0.5) * hl} L${x2},${y2} L${x2 - Math.cos(ang + 0.5) * hl},${y2 - Math.sin(ang + 0.5) * hl}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      S.screen.appendChild(d); const ln = d.querySelector('.ln'), hd = d.querySelector('.hd'); const L = ln.getTotalLength ? 2000 : 2000;
      ln.style.strokeDasharray = L; tl.fromTo(ln, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut', immediateRender: true }, at);
      tl.fromTo(hd, { opacity: 0 }, { opacity: 1, duration: 0.1, immediateRender: true }, at + 0.5); k.sfx(at, 'swoosh', 0.5);
      if (out != null) tl.to(d, { opacity: 0, duration: 0.25 }, out);
    },

    finalize() {
      // shot visibility + per-shot camera
      frameFns.unshift(t => {
        for (const S of shots) {
          const on = t >= S.from && t < S.visTo; S.el.style.display = on ? 'block' : 'none'; if (!on) continue;
          const p = (t - S.from) / Math.max(0.1, S.to - S.from);
          const z = S.cam.z.get(t) * (1 + S.push * E.inOut(p)); let fx = S.cam.x.get(t), fy = S.cam.y.get(t);
          const sh = within(S.cam.shake, t); if (sh) { const a = sh[2] * (1 - (t - sh[0]) / (sh[1] - sh[0])); fx += Math.sin(t * 83) * a; fy += Math.cos(t * 67) * a; }
          S.stage.style.transform = `translate(${W / 2}px,${H / 2}px) scale(${z.toFixed(4)}) translate(${(-fx).toFixed(1)}px,${(-fy).toFixed(1)}px)`;
          if (sh) S.screen.style.transform = `translate(${(Math.sin(t * 83) * sh[2] * 0.5).toFixed(1)}px,${(Math.cos(t * 67) * sh[2] * 0.5).toFixed(1)}px)`; else S.screen.style.transform = '';
        }
      });
      const fd = document.getElementById('fade');
      if (o.fadeIn > 0) tl.fromTo(fd, { opacity: 1 }, { opacity: 0, duration: o.fadeIn, ease: 'power1.out' }, 0); else fd.style.opacity = 0;
      if (o.fadeOut > 0) tl.to(fd, { opacity: 1, duration: o.fadeOut, ease: 'power1.in' }, D - o.fadeOut);
      tl.set({}, {}, D);
    },
  };

  // captions: chunk on screen, current word highlighted (timing estimated by characters)
  const capSpan = document.querySelector('#captions span'); const caps = (o.captions || []).map(c => {
    const ws = c.text.split(/\s+/); const tot = ws.reduce((a, w) => a + w.length + 1, 0); let acc = 0;
    return { ...c, ws: ws.map(w => { const s = c.start + (c.end - c.start) * acc / tot; acc += w.length + 1; return { w, s }; }) };
  });
  let lastCap = '';
  frameFns.push(t => {
    const c = caps.find(c => t >= c.start && t < c.end); let html = '';
    if (c) { let ci = 0; c.ws.forEach((w, i) => { if (t >= w.s) ci = i; }); html = c.ws.map((w, i) => `<i${i === ci ? ' class="on"' : ''}>${w.w}</i>`).join(''); }
    if (html !== lastCap) { capSpan.innerHTML = html; lastCap = html; }
  });

  window.__seek = async (t) => { tl.time(Math.min(t, D)); for (const f of frameFns) f(t); return true; };
  window.__kit = k;
  return k;
}
