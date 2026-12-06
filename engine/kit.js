// concept2video kit — deterministic, seekable 3D + motion-graphics toolkit.
// Every visual is a pure function of time t: GSAP timeline (paused, seeked) + onFrame(t) updaters.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const THEMES = {
  midnight: { bg1: '#050914', bg2: '#10204a', ink: '#f2f5ff', muted: '#97a7cc', a: ['#38bdf8', '#f472b6', '#facc15', '#34d399', '#a78bfa', '#fb923c'] },
  ember:    { bg1: '#0b0505', bg2: '#33130b', ink: '#fff4ec', muted: '#cfae9e', a: ['#fb923c', '#f43f5e', '#fde047', '#2dd4bf', '#c084fc', '#60a5fa'] },
  forest:   { bg1: '#020f0b', bg2: '#0b3226', ink: '#effff7', muted: '#97c4b2', a: ['#34d399', '#a3e635', '#fbbf24', '#38bdf8', '#f472b6', '#c4b5fd'] },
  daylight: { bg1: '#e9effc', bg2: '#ffffff', ink: '#0b1220', muted: '#55627d', light: true, a: ['#2563eb', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6', '#0ea5e9'] },   // bright SaaS / launch look
  violet:   { bg1: '#07041a', bg2: '#24124d', ink: '#f6f2ff', muted: '#ab9fd0', a: ['#a78bfa', '#22d3ee', '#f472b6', '#fbbf24', '#4ade80', '#fb7185'] },
};

function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let _glowTex = null;
function glowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.85)');
  gr.addColorStop(0.45, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c); _glowTex.colorSpace = THREE.SRGBColorSpace; return _glowTex;
}
let _dotTex = null;
function dotTexture() {
  if (_dotTex) return _dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
  _dotTex = new THREE.CanvasTexture(c); return _dotTex;
}

export async function createKit(o) {
  const W = o.width, H = o.height, D = o.duration;
  const base = THEMES[o.theme] || THEMES.midnight;
  const theme = { ...base, a: [...base.a] };
  if (o.brand?.colors) o.brand.colors.forEach((c, i) => theme.a[i] = c);
  const frame = document.getElementById('frame');
  const vars = { '--W': W + 'px', '--H': H + 'px', '--bg1': theme.bg1, '--bg2': theme.bg2, '--ink': theme.ink, '--muted': theme.muted };
  theme.a.forEach((c, i) => vars['--a' + i] = c);
  Object.entries(vars).forEach(([k, v]) => frame.style.setProperty(k, v));
  frame.classList.toggle('k-light', !!theme.light);
  await Promise.all(['400', '600', '700'].map(w => document.fonts.load(`${w} 40px "Hind Siliguri"`, 'অআ').catch(() => null)));
  await document.fonts.ready;

  // ---------- three setup ----------
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  const RS = o.render?.scale ?? 1, MSAA = o.render?.msaa ?? 4, BLOOM = o.render?.bloom ?? true, RTT = o.render?.rt === 'byte' ? THREE.UnsignedByteType : THREE.HalfFloatType;
  const RW = Math.round(W * RS), RH = Math.round(H * RS);
  renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 3000);

  // gradient background
  const bgc = document.createElement('canvas'); bgc.width = 960; bgc.height = 540;
  const bg = bgc.getContext('2d'); const rg = bg.createRadialGradient(480, 230, 30, 480, 270, 620);
  rg.addColorStop(0, theme.bg2); rg.addColorStop(1, theme.bg1); bg.fillStyle = rg; bg.fillRect(0, 0, 960, 540);
  const bgTex = new THREE.CanvasTexture(bgc); bgTex.colorSpace = THREE.SRGBColorSpace; scene.background = bgTex;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x10131f, 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(6, 10, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(theme.a[0]), 1.2); rim.position.set(-8, 3, -6); scene.add(rim);

  const rt = new THREE.WebGLRenderTarget(RW, RH, { type: RTT, samples: MSAA });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(Math.round(RW / 2), Math.round(RH / 2)), 0.6, 0.55, 0.85);
  bloom.enabled = BLOOM;
  composer.addPass(bloom); composer.addPass(new OutputPass());

  // ---------- timeline + frame updaters ----------
  gsap.ticker.sleep(); gsap.ticker.lagSmoothing(0);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.9 } });
  const frameFns = [], postFns = [];
  const ui = document.getElementById('ui');
  const rand = mulberry32(1337 + (o.sceneIndex || 0));

  // camera rig: tweened position/look + yaw orbit + gentle handheld drift
  const rig = { pos: new THREE.Vector3(0, 2, 18), look: new THREE.Vector3(0, 0, 0), yaw: 0, yawRate: 0, pitch: 0, drift: 0.12, fov: 38, roll: 0 };
  const _off = new THREE.Vector3();
  function applyRig(t) {
    _off.copy(rig.pos).sub(rig.look);
    _off.applyAxisAngle(new THREE.Vector3(0, 1, 0), rig.yaw + rig.yawRate * t);
    camera.position.copy(rig.look).add(_off);
    const d = rig.drift;
    camera.position.x += d * Math.sin(t * 0.53) + d * 0.4 * Math.sin(t * 1.31);
    camera.position.y += d * 0.7 * Math.sin(t * 0.71 + 1.3);
    camera.position.z += d * 0.5 * Math.sin(t * 0.37 + 0.4);
    camera.lookAt(rig.look);
    camera.rotation.z += rig.roll;
    if (camera.fov !== rig.fov) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
  }

  // ---------- html helpers ----------
  const px = (v, total) => typeof v === 'number' ? (v <= 1.0001 ? v * total : v) + 'px' : v;
  function el(tag, cls, html, style = {}) {
    const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html;
    Object.assign(e.style, style); ui.appendChild(e); return e;
  }
  // *word* or *several words* = accent colour (same syntax as toon's k.big); | = line break
  function splitWords(text, cls = '') {
    let hl = false;
    return String(text).replace(/\|/g, '<br>').split(/(\s+|<br>)/).filter(s => s.length).map(w => {
      if (w === '<br>') return '<br>'; if (/^\s+$/.test(w)) return ' ';
      let on = hl; if (w.startsWith('*')) { on = true; w = w.slice(1); }
      if (w.endsWith('*')) { w = w.slice(0, -1); hl = false; } else hl = on;
      return `<span class="k-word ${cls}${on ? ' k-hl' : ''}"><span>${w}</span></span>`;
    }).join('');
  }
  function revealWords(container, at, { stagger = 0.06, dur = 0.85 } = {}) {
    const inner = container.querySelectorAll('.k-word > span');
    tl.fromTo(inner, { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: dur, stagger, ease: 'power4.out' }, at);
    return inner.length * stagger + dur;
  }
  function exitEl(e, at, dur = 0.5) { if (at != null) tl.to(e, { opacity: 0, y: -24, duration: dur, ease: 'power2.in' }, at); }

  const k = {
    THREE, gsap, tl, scene, camera, renderer, rig, ui, theme, W, H, duration: D, cues: o.cues, bloom, rand,
    color: i => theme.a[((i % theme.a.length) + theme.a.length) % theme.a.length],
    hot(c, m = 2.5) { return new THREE.Color(c).multiplyScalar(m); },
    // music-driven videos: k.beats = this scene's beat times; k.beat(i) = the i-th beat (falls back to a 120 bpm grid)
    beats: o.beats || [], beat(i, off = 0) { const b = o.beats || []; return (i < b.length ? b[i] : (b.length ? b[b.length - 1] + (i - b.length + 1) * (b.length > 1 ? b[1] - b[0] : 0.5) : i * 0.5)) + off; },
    cue(i, off = 0) { const c = o.cues[Math.max(0, Math.min(o.cues.length - 1, i))]; return (i >= o.cues.length ? D - 0.6 : c.start) + off; },
    cueEnd(i, off = 0) { const c = o.cues[Math.max(0, Math.min(o.cues.length - 1, i))]; return c.end + off; },
    onFrame(fn) { frameFns.push(fn); },
    el,

    // ===== typography =====
    title(text, { at = 0.4, out = null, size = 120, y = 0.46, kicker = null, sub = null, subSize = 40, color = null, maxWidth = 0.82 } = {}) {
      const box = el('div', 'k-title', null, { top: px(y, H), transform: 'translateY(-50%)', fontSize: size + 'px', padding: `0 ${(1 - maxWidth) / 2 * 100}%`, color: color || 'var(--ink)' });
      let html = '';
      if (kicker) html += `<div class="k-kicker" style="font-size:${Math.round(size * 0.22)}px;margin-bottom:${Math.round(size * 0.28)}px">${splitWords(kicker)}</div>`;
      html += `<div class="k-main">${splitWords(text)}</div>`;
      if (sub) html += `<div class="k-sub" style="font-size:${subSize}px;margin-top:${Math.round(size * 0.32)}px;font-weight:400;letter-spacing:-0.01em">${splitWords(sub)}</div>`;
      box.innerHTML = html;
      revealWords(box, at, { stagger: 0.07 });
      exitEl(box, out); return box;
    },
    headline(text, { at = 0.4, out = null, x = 0.065, y = 0.15, size = 60, maxWidth = 820, sub = null } = {}) {
      const box = el('div', 'k-head', `<span class="bar"></span><div>${splitWords(text)}</div>` + (sub ? `<div class="k-sub" style="font-size:${Math.round(size * 0.48)}px;margin-top:18px;font-weight:450">${splitWords(sub)}</div>` : ''),
        { left: px(x, W), top: px(y, H), fontSize: size + 'px', maxWidth: maxWidth + 'px', lineHeight: 1.08 });
      tl.fromTo(box.querySelector('.bar'), { scaleX: 0 }, { scaleX: 1, duration: 0.7 }, at);
      revealWords(box, at + 0.12);
      exitEl(box, out); return box;
    },
    bullets(items, { at = 1, step = 0.7, x = 0.065, y = 0.42, size = 40, out = null, color = 0 } = {}) {
      const ul = el('ul', 'k-bullets', items.map(t => `<li><i style="background:${k.color(color)};box-shadow:0 0 18px ${k.color(color)}"></i><span>${t}</span></li>`).join(''),
        { left: px(x, W), top: px(y, H), fontSize: size + 'px' });
      ul.querySelectorAll('li').forEach((li, i) => {
        const when = Array.isArray(at) ? at[i] : at + i * step;
        tl.fromTo(li, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.7 }, when);
      });
      exitEl(ul, out); return ul;
    },
    stat(value, { at = 0.5, dur = 1.8, prefix = '', suffix = '', decimals = 0, label = '', x = 0.5, y = 0.5, size = 160, out = null, color = 0 } = {}) {
      const box = el('div', 'k-stat', `<b style="font-size:${size}px;color:${k.color(color)};text-shadow:0 0 50px ${k.color(color)}55">${prefix}0${suffix}</b>` + (label ? `<span style="font-size:${Math.round(size * 0.24)}px">${label}</span>` : ''),
        { left: px(x, W), top: px(y, H) });
      const b = box.querySelector('b'); const p = { v: 0 };
      const fmt = v => prefix + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      tl.fromTo(box, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6 }, at);
      tl.fromTo(p, { v: 0 }, { v: value, duration: dur, ease: 'power2.out', onUpdate: () => b.textContent = fmt(p.v) }, at);
      exitEl(box, out); return box;
    },
    chip(text, { at = 0.5, out = null, x = 0.5, y = 0.5, size = 30, color = 0, center = true } = {}) {
      const c = el('div', 'k-chip', text, { left: px(x, W), top: px(y, H), fontSize: size + 'px', borderColor: k.color(color) + '88', transform: center ? 'translate(-50%,-50%)' : '' });
      tl.fromTo(c, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(2)' }, at);
      exitEl(c, out); return c;
    },
    card({ title, body = '', icon = null, color = 0, x = 0.1, y = 0.3, w = 460, at = 0.5, out = null, size = 36 }) {
      const c = el('div', 'k-card', (icon ? `<div class="ico" style="background:${k.color(color)}">${icon}</div>` : '') +
        `<h3 style="font-size:${size}px">${title}</h3>` + (body ? `<p style="font-size:${Math.round(size * 0.72)}px">${body}</p>` : ''),
        { left: px(x, W), top: px(y, H), width: w + 'px' });
      const ico = c.querySelector('.ico svg'); if (ico) { ico.setAttribute('width', 30); ico.setAttribute('height', 30); ico.style.stroke = '#061022'; }
      tl.fromTo(c, { opacity: 0, y: 50, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.8 }, at);
      exitEl(c, out); return c;
    },
    async icon(name) {
      const r = await fetch(`/vendor/node_modules/lucide-static/icons/${name}.svg`);
      return r.ok ? (await r.text()).replace(/<!--.*?-->/gs, '') : '';
    },

    // tracked label on a 3D object/point. opts.facing: {center: Vector3} hides when on far side of a sphere
    label(target, text, { at = 0.5, out = null, color = 0, rise = 70, size = 26, facing = null, side = 'up' } = {}) {
      const c = el('div', 'k-label', `<span class="line"></span><span class="pill">${text}</span>`, { fontSize: size + 'px' });
      c.style.setProperty('--lc', k.color(color));
      const line = c.querySelector('.line'), pill = c.querySelector('.pill');
      line.style.height = rise + 'px';
      const st = { o: 0 }; const wp = new THREE.Vector3(), n = new THREE.Vector3(), v = new THREE.Vector3();
      tl.fromTo(st, { o: 0 }, { o: 1, duration: 0.5, ease: 'power2.out' }, at);
      tl.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 0.5 }, at);
      if (out != null) tl.to(st, { o: 0, duration: 0.4, ease: 'power2.in' }, out);
      postFns.push(() => {
        if (target.isObject3D) target.getWorldPosition(wp); else wp.copy(target);
        let f = 1;
        if (facing) { n.copy(wp).sub(facing.center).normalize(); v.copy(camera.position).sub(wp).normalize(); f = THREE.MathUtils.clamp((n.dot(v) - 0.05) / 0.25, 0, 1); }
        const p = wp.clone().project(camera);
        if (p.z > 1) f = 0;
        const sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H;
        c.style.opacity = st.o * f;
        c.style.transform = `translate(${sx}px, ${sy}px)`;
        const pw = pill.offsetWidth, ph = pill.offsetHeight;
        pill.style.transform = `translate(${-pw / 2}px, ${-(rise + ph)}px)`;
        line.style.top = (-rise) + 'px';
      });
      return c;
    },

    // ===== 3D building blocks =====
    camSet(pos, look, fov) { rig.pos.set(...pos); rig.look.set(...look); if (fov) rig.fov = fov; },
    cam(at, { pos = null, look = null, dur = 2.6, ease = 'power2.inOut', fov = null, yaw = null, roll = null } = {}) {
      if (pos) tl.to(rig.pos, { x: pos[0], y: pos[1], z: pos[2], duration: dur, ease }, at);
      if (look) tl.to(rig.look, { x: look[0], y: look[1], z: look[2], duration: dur, ease }, at);
      if (fov) tl.to(rig, { fov, duration: dur, ease }, at);
      if (yaw != null) tl.to(rig, { yaw, duration: dur, ease }, at);
      if (roll != null) tl.to(rig, { roll, duration: dur, ease }, at);
    },
    glow(color, size = 1, opacity = 1) {
      const m = new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity });
      const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
    },
    orb(color, r = 0.3, { glow = 4, intensity = 3 } = {}) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: k.hot(color, intensity), toneMapped: true })));
      if (glow) g.add(k.glow(color, r * glow, 0.9));
      return g;
    },
    mat(color, { metal = 0.1, rough = 0.35, emissive = 0, opacity = 1, clearcoat = 0.4 } = {}) {
      return new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color), metalness: metal, roughness: rough, clearcoat, clearcoatRoughness: 0.3,
        emissive: new THREE.Color(color), emissiveIntensity: emissive, transparent: opacity < 1, opacity });
    },
    rbox(w, h, d, color, opts = {}) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * (opts.radius ?? 0.18)), k.mat(color, opts));
      return m;
    },
    sphere(r, color, opts = {}) { return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), k.mat(color, opts)); },
    dust({ count = 1200, spread = 70, size = 0.07, color = '#9fb7ff', opacity = 0.55, speed = 0.015 } = {}) {
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) { pos[i * 3] = (rand() - 0.5) * spread; pos[i * 3 + 1] = (rand() - 0.5) * spread * 0.6; pos[i * 3 + 2] = (rand() - 0.5) * spread; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dotTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, alphaTest: 0.01 }));
      scene.add(p); frameFns.push(t => { p.rotation.y = t * speed; p.rotation.x = Math.sin(t * 0.05) * 0.05; }); return p;
    },
    grid({ size = 120, div = 60, color = null, y = -4, opacity = 0.35 } = {}) {
      const g = new THREE.GridHelper(size, div, new THREE.Color(color || theme.a[0]), new THREE.Color(color || theme.a[0]));
      g.material.transparent = true; g.material.opacity = opacity; g.material.depthWrite = false; g.position.y = y;
      scene.fog = scene.fog || new THREE.Fog(theme.bg1, 20, 70); scene.add(g); return g;
    },
    // progressive glowing tube along any curve or point list
    tube(curveOrPts, { color = 0, width = 0.04, at = 0.5, dur = 1.4, segs = 160, ease = 'power2.inOut', parent = scene, intensity = 2.2, out = null } = {}) {
      const curve = curveOrPts.getPoint ? curveOrPts : new THREE.CatmullRomCurve3(curveOrPts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)));
      const geo = new THREE.TubeGeometry(curve, segs, width, 8, false);
      const col = typeof color === 'number' ? k.color(color) : color;
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: k.hot(col, intensity), transparent: true, opacity: 1 }));
      const total = geo.index.count; const p = { v: 0 };
      const upd = () => geo.setDrawRange(0, Math.floor(p.v * total / 6) * 6);
      upd(); tl.fromTo(p, { v: 0 }, { v: 1, duration: dur, ease, onUpdate: upd }, at);
      if (out != null) tl.to(mesh.material, { opacity: 0, duration: 0.5 }, out);
      parent.add(mesh); mesh.userData.curve = curve; return mesh;
    },
    // glowing orb travelling along a curve during [at, at+dur]
    traveler(curve, { color = 0, size = 0.16, at = 0.5, dur = 1.6, ease = 'power1.inOut', parent = scene, hold = false } = {}) {
      const col = typeof color === 'number' ? k.color(color) : color;
      const o = k.orb(col, size, { glow: 6 }); o.visible = false; parent.add(o);
      const p = { u: 0 };
      const upd = () => o.position.copy(curve.getPoint(Math.min(1, Math.max(0, p.u))));
      tl.set(o, { visible: true }, at);
      tl.fromTo(p, { u: 0 }, { u: 1, duration: dur, ease, onUpdate: upd }, at);
      if (!hold) tl.set(o, { visible: false }, at + dur + 0.05);
      return o;
    },
    pop(obj, at, { dur = 0.9, ease = 'back.out(1.7)', from = 0.001 } = {}) {
      const s = obj.scale.clone();
      tl.fromTo(obj.scale, { x: s.x * from, y: s.y * from, z: s.z * from }, { x: s.x, y: s.y, z: s.z, duration: dur, ease }, at);
      return obj;
    },
    fade(obj, at, { to = 1, from = null, dur = 0.8 } = {}) {
      obj.traverse(m => {
        if (!m.material) return; const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach(mt => { mt.transparent = true; const target = mt.userData.baseOpacity ?? (mt.userData.baseOpacity = mt.opacity);
          tl.fromTo(mt, { opacity: from ?? (to > 0 ? 0 : target) }, { opacity: to * target, duration: dur, ease: 'power2.inOut' }, at); });
      });
      return obj;
    },
    hide(obj, at) { tl.set(obj, { visible: false }, at); }, show(obj, at) { obj.visible = false; tl.set(obj, { visible: true }, at); },
    spin(obj, { y = 0.1, x = 0, z = 0 } = {}) { const r0 = obj.rotation.clone(); frameFns.push(t => { obj.rotation.set(r0.x + x * t, r0.y + y * t, r0.z + z * t); }); },
    bob(obj, { amp = 0.12, freq = 0.6, phase = 0 } = {}) { const y0 = obj.position.y; frameFns.push(t => obj.position.y = y0 + amp * Math.sin(t * freq * Math.PI * 2 * 0.5 + phase)); },
    pulse(obj, at, { scale = 1.35, dur = 0.5 } = {}) { const s = obj.scale.x; tl.to(obj.scale, { x: s * scale, y: s * scale, z: s * scale, duration: dur / 2, ease: 'power2.out', yoyo: true, repeat: 1 }, at); },

    // text rendered onto a 3D plane (for words that live in the scene)
    textPlane(text, { size = 0.6, color = '#ffffff', weight = 700, font = 'Inter Display', glow = 0 } = {}) {
      const c = document.createElement('canvas'); const g = c.getContext('2d'); const fpx = 160;
      g.font = `${weight} ${fpx}px "${font}", "Hind Siliguri"`; const w = Math.ceil(g.measureText(text).width) + 40;
      c.width = w; c.height = fpx * 1.35; g.font = `${weight} ${fpx}px "${font}", "Hind Siliguri"`; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 20, c.height / 2);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size * w / fpx, size * c.height / fpx),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: glow ? k.hot('#fff', glow) : new THREE.Color(0.8, 0.8, 0.8) }));
      return m;
    },

    // ----- globe with real land mask -----
    async globe({ radius = 5, dots = 26000, dotSize = 0.055, color = null, ocean = '#071029', atmosphere = null, landOnly = true } = {}) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.995, 96, 64), new THREE.MeshStandardMaterial({ color: ocean, roughness: 0.75, metalness: 0.1 }));
      group.add(core);
      let mask = null;
      if (landOnly) {
        const topo = await (await fetch('/vendor/node_modules/world-atlas/land-110m.json')).json();
        const { feature } = await import('/vendor/node_modules/topojson-client/src/index.js');
        const land = feature(topo, topo.objects.land);
        const MW = 2048, MH = 1024; const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d');
        g.fillStyle = '#fff';
        for (const f of land.features) {
          const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
          for (const poly of polys) { g.beginPath(); for (const ring of poly) { ring.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * MW, y = (90 - la) / 180 * MH; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); } g.fill('evenodd'); }
        }
        mask = g.getImageData(0, 0, MW, MH).data;
        group.userData.isLand = (lat, lon) => mask[(Math.floor((90 - lat) / 180 * (MH - 1)) * MW + Math.floor((lon + 180) / 360 * (MW - 1))) * 4] > 128;
      }
      const pts = []; const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < dots; i++) {
        const y = 1 - (i / (dots - 1)) * 2, rr = Math.sqrt(1 - y * y), th = golden * i;
        const x = Math.cos(th) * rr, z = Math.sin(th) * rr;
        const lat = Math.asin(y) * 180 / Math.PI; let lon = Math.atan2(z, -x) * 180 / Math.PI - 180; if (lon < -180) lon += 360;
        if (mask && !group.userData.isLand(lat, lon)) continue;
        pts.push(x * radius, y * radius, z * radius);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const dotCol = color || theme.a[0];
      group.add(new THREE.Points(g, new THREE.PointsMaterial({ size: dotSize, map: dotTexture(), color: k.hot(dotCol, 1.25), transparent: true, alphaTest: 0.3, depthWrite: true })));
      // fresnel atmosphere
      const atm = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.13, 64, 48), new THREE.ShaderMaterial({
        uniforms: { c: { value: new THREE.Color(atmosphere || dotCol) } }, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vP = mv.xyz; gl_Position = projectionMatrix*mv; }',
        fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vP; void main(){ float d = -dot(vN, normalize(-vP)); float f = pow(clamp(d*2.2, 0., 1.), 4.5); gl_FragColor = vec4(c*0.9, f*0.5); }' }));
      group.add(atm);
      const center = new THREE.Vector3();
      const latLon = (lat, lon, alt = 0) => { const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180, r = radius * (1 + alt);
        return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
      // great-circle arc curve between two lat/lon pairs, lifted off the surface
      const arcCurve = (a, b, lift = 0.25) => {
        const va = latLon(...a).normalize(), vb = latLon(...b).normalize();
        const ang = va.angleTo(vb); const h = lift * Math.min(1, ang / 1.2 + 0.25);
        const c = new THREE.Curve(); c.getPoint = (u, tgt = new THREE.Vector3()) => {
          const s = Math.sin(ang); const p = va.clone().multiplyScalar(Math.sin((1 - u) * ang) / s).add(vb.clone().multiplyScalar(Math.sin(u * ang) / s));
          return tgt.copy(p.normalize().multiplyScalar(radius * (1.005 + h * Math.sin(Math.PI * u)))); };
        return c;
      };
      const marker = (lat, lon, colorIdx = 1, size = 0.09) => { const m = k.orb(k.color(colorIdx), size, { glow: 7 }); m.position.copy(latLon(lat, lon, 0.01)); group.add(m); return m; };
      // rotation that brings lat/lon to face the camera (+z). Returns {x, y} for group.rotation
      const face = (lat, lon) => { const p = latLon(lat, lon); const y = Math.atan2(-p.x, p.z);
        const z2 = -p.x * Math.sin(y) + p.z * Math.cos(y); return { x: Math.atan2(p.y, z2), y }; };
      scene.add(group);
      return { group, radius, latLon, arcCurve, marker, center, face, worldCenter: () => group.getWorldPosition(new THREE.Vector3()) };
    },

    // ----- 3D bar chart -----
    bars(values, { labels = [], colors = null, at = 0.5, stagger = 0.18, spacing = 1.6, width = 1, scale = 1, parent = scene, x0 = null, valueFmt = v => v, labelSize = 26 } = {}) {
      const g = new THREE.Group(); parent.add(g); const n = values.length; const start = x0 ?? -(n - 1) * spacing / 2; const out = [];
      values.forEach((v, i) => {
        const geo = new RoundedBoxGeometry(width, 1, width, 3, width * 0.12); geo.translate(0, 0.5, 0);
        const col = colors ? (typeof colors[i] === 'number' ? k.color(colors[i]) : colors[i]) : k.color(i);
        const m = new THREE.Mesh(geo, k.mat(col, { emissive: 0.35, rough: 0.3 })); m.position.x = start + i * spacing; m.scale.y = 0.001; g.add(m);
        tl.to(m.scale, { y: Math.max(0.001, v * scale), duration: 1.1, ease: 'power3.out' }, at + i * stagger);
        const top = new THREE.Object3D(); top.position.set(m.position.x, v * scale + 0.15, 0); g.add(top);
        if (labels[i] != null) k.label(top, `${labels[i]}${valueFmt ? ' · ' + valueFmt(v) : ''}`, { at: at + i * stagger + 0.6, color: typeof colors?.[i] === 'number' ? colors[i] : i, rise: 30, size: labelSize });
        out.push(m);
      });
      return { group: g, bars: out };
    },

    // ----- node network -----
    network({ count = 18, radius = 5, seed = 7, color = 0, linkDist = 3.6, at = 0.5, dur = 2, nodeSize = 0.14, parent = scene } = {}) {
      const r = mulberry32(seed); const g = new THREE.Group(); parent.add(g); const nodes = [];
      for (let i = 0; i < count; i++) {
        const v = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.7, r() - 0.5).normalize().multiplyScalar(radius * (0.45 + r() * 0.55));
        const o = k.orb(k.color(i % 3 === 0 ? color + 1 : color), nodeSize, { glow: 6 }); o.position.copy(v); g.add(o); nodes.push(o);
        k.pop(o, at + (i / count) * dur * 0.6, { dur: 0.6 });
      }
      const pairs = [];
      for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) if (nodes[i].position.distanceTo(nodes[j].position) < linkDist) pairs.push([i, j]);
      // guarantee one connected graph: join components by their closest node pair
      const par = nodes.map((_, i) => i); const find = x => par[x] === x ? x : (par[x] = find(par[x]));
      pairs.forEach(([a, b]) => par[find(a)] = find(b));
      for (;;) {
        const roots = new Set(nodes.map((_, i) => find(i))); if (roots.size < 2) break;
        let best = null; for (let i = 0; i < count; i++) for (let j = 0; j < count; j++) if (find(i) !== find(j)) {
          const d = nodes[i].position.distanceTo(nodes[j].position); if (!best || d < best[2]) best = [i, j, d]; }
        pairs.push([best[0], best[1]]); par[find(best[0])] = find(best[1]);
      }
      const edges = pairs.map(([i, j]) => ({ a: i, b: j, mesh: k.tube([nodes[i].position.clone(), nodes[j].position.clone()], { color, width: 0.015, at: at + 0.3 + r() * dur * 0.7, dur: 0.8, segs: 8, intensity: 1.2, parent: g }) }));
      return { group: g, nodes, edges };
    },

    // ===== recorded product footage =====
    // A recorded screen (mp4/webm) inside a device frame, as a DOM layer. Frame-exact: every frame seeks the video.
    // opts.frame: 'browser' | 'phone' | 'none'; opts.offset: seconds into the clip at `at`; zooms via k.zoom(screen, …)
    // anchors: [{t: sceneTime, v: clipTime}, …] pins footage moments to narration cues; between anchors the clip plays
    // linearly (same v twice = freeze frame). Without anchors the clip plays at 1× from `at` starting at `offset`.
    screen(src, { at = 0, out = null, offset = 0, w = 0.78, x = 0.5, y = 0.5, frame = 'browser', url = 'app.example.com', radius = 18, shadow = true, cursor = null, anchors = null } = {}) {
      const width = typeof w === 'number' && w <= 1 ? w * W : w;
      const wrap = el('div', 'k-screen k-screen-' + frame, null, { left: px(x, W), top: px(y, H), width: width + 'px' });
      const bar = frame === 'browser' ? `<div class="bar"><i></i><i></i><i></i><span>${url}</span></div>` : frame === 'phone' ? '<div class="notch"></div>' : '';
      const still = /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(src);   // a screenshot instead of recorded footage
      wrap.innerHTML = `<div class="dev">${bar}<div class="view">${still ? '<img alt="">' : '<video muted playsinline preload="auto"></video>'}<div class="cur"></div></div></div>`;
      const vid = wrap.querySelector(still ? 'img' : 'video'); vid.src = src;
      const ready = still ? vid.decode().catch(() => null) : new Promise(res => { vid.addEventListener('loadedmetadata', res, { once: true }); vid.load(); });
      const view = wrap.querySelector('.view'); const cur = wrap.querySelector('.cur'); if (!cursor) cur.style.display = 'none';
      const st = { o: 0, zx: 0.5, zy: 0.5, zs: 1 };
      tl.fromTo(st, { o: 0 }, { o: 1, duration: 0.7, ease: 'power2.out' }, at);
      tl.fromTo(wrap, { scale: 0.94, y: 30 }, { scale: 1, y: 0, duration: 0.9, ease: 'power3.out' }, at);
      if (out != null) tl.to(st, { o: 0, duration: 0.5, ease: 'power2.in' }, out);
      let lastT = -1;
      asyncFns.push(async (t) => {
        wrap.style.opacity = st.o; if (st.o <= 0) return;
        await ready;
        let raw = offset + (t - at);
        if (anchors && anchors.length) {
          const A = anchors;
          if (t <= A[0].t) raw = A[0].v - (A[0].t - t);
          else if (t >= A[A.length - 1].t) raw = A[A.length - 1].v + (t - A[A.length - 1].t);
          else { let i = 0; while (A[i + 1].t <= t) i++; const u = (t - A[i].t) / Math.max(1e-6, A[i + 1].t - A[i].t); raw = A[i].v + (A[i + 1].v - A[i].v) * u; }
        }
        const vt = still ? raw : Math.max(0, Math.min(vid.duration - 0.001, raw));
        if (!still && Math.abs(vid.currentTime - vt) > 0.004 && vt !== lastT) {
          lastT = vt;
          await new Promise(res => { const done = () => { vid.removeEventListener('seeked', done); res(); }; vid.addEventListener('seeked', done); vid.currentTime = vt; setTimeout(res, 1500); });
        }
        vid.style.transformOrigin = `${st.zx * 100}% ${st.zy * 100}%`; vid.style.transform = `scale(${st.zs})`;
        if (cursor) {   // synthetic cursor following the recorded action log [{t, x, y, click}]
          const ct = raw; let p = cursor[0];
          for (let i = 0; i < cursor.length; i++) if (cursor[i].t <= ct) p = cursor[i]; else break;
          const nx = cursor.find(c => c.t > ct); let cx = p.x, cy = p.y;
          if (nx && nx.t - p.t > 0.001) { const u = Math.min(1, Math.max(0, (ct - p.t) / Math.max(0.35, nx.t - p.t))); const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; cx = p.x + (nx.x - p.x) * e; cy = p.y + (nx.y - p.y) * e; }
          const r = view.getBoundingClientRect(); const sx = (cx - st.zx) * st.zs + st.zx, sy = (cy - st.zy) * st.zs + st.zy;
          cur.style.transform = `translate(${sx * r.width}px, ${sy * r.height}px)`;
          const clicking = cursor.some(c => c.click && ct >= c.t && ct < c.t + 0.35); cur.classList.toggle('click', clicking);
        }
      });
      st.anchors = anchors; st.at = at; st.offset = offset; wrap.userData = st; return wrap;
    },
    // scene time at which the footage reaches clip time v (inverse of the anchors), for timing zooms and spotlights
    clipAt(screenEl, v) {
      const A = screenEl.userData.anchors; if (!A || !A.length) return screenEl.userData.at + (v - screenEl.userData.offset);
      if (v <= A[0].v) return A[0].t - (A[0].v - v);
      for (let i = 0; i < A.length - 1; i++) if (v >= A[i].v && v <= A[i + 1].v && A[i + 1].v > A[i].v) return A[i].t + (v - A[i].v) / (A[i + 1].v - A[i].v) * (A[i + 1].t - A[i].t);
      return A[A.length - 1].t + (v - A[A.length - 1].v);
    },
    // zoom into a point of a screen() (fractions of the video) over dur seconds; scale 1 = full view
    zoom(screenEl, at, { x = 0.5, y = 0.5, scale = 1.8, dur = 1.2, ease = 'power2.inOut' } = {}) {
      tl.to(screenEl.userData, { zx: x, zy: y, zs: scale, duration: dur, ease }, at);
    },
    // highlight ring / box on a screen() region (fractions), e.g. around a button being clicked
    spot(screenEl, { at, out, x, y, w = 0.12, h = 0.08, color = 2, label = null }) {
      const view = screenEl.querySelector('.view');
      const b = document.createElement('div'); b.className = 'k-spot'; b.style.setProperty('--sc', k.color(color));
      b.innerHTML = label ? `<span>${label}</span>` : ''; view.appendChild(b);
      const place = () => { const r = view.getBoundingClientRect(); const s = screenEl.userData;
        const tx = (x - s.zx) * s.zs + s.zx, ty = (y - s.zy) * s.zs + s.zy;
        b.style.left = (tx - w * s.zs / 2) * r.width + 'px'; b.style.top = (ty - h * s.zs / 2) * r.height + 'px'; b.style.width = w * s.zs * r.width + 'px'; b.style.height = h * s.zs * r.height + 'px'; };
      frameFns.push(place);
      tl.fromTo(b, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, at);
      if (out != null) tl.to(b, { opacity: 0, duration: 0.3 }, out);
      return b;
    },

    // ===== launch-video presets =====
    // logo reveal: SVG/PNG from the project folder (or text wordmark), glow sweep, optional tagline
    logo(src, { at = 0.3, out = null, size = 360, y = 0.42, tagline = null, text = null, color = 0 } = {}) {
      const box = el('div', 'k-logo', null, { top: px(y, H), left: '50%', transform: 'translate(-50%,-50%)' });
      box.innerHTML = (src ? `<img src="${src}" style="width:${size}px;display:block">` : `<div class="word" style="font-size:${size * 0.4}px">${text}</div>`) +
        `<div class="sweep"></div>` + (tagline ? `<div class="tag" style="font-size:${Math.round(size * 0.11)}px">${splitWords(tagline)}</div>` : '');
      box.style.setProperty('--lc', k.color(color));
      tl.fromTo(box, { opacity: 0, scale: 0.8, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out' }, at);
      tl.fromTo(box.querySelector('.sweep'), { xPercent: -160 }, { xPercent: 160, duration: 1.2, ease: 'power2.inOut' }, at + 0.5);
      if (tagline) revealWords(box, at + 0.9, { stagger: 0.05 });
      exitEl(box, out); return box;
    },
    // three to four feature tiles, staggered in
    featureGrid(items, { at = 0.5, out = null, y = 0.52, w = 380, size = 32, step = 0.18 } = {}) {
      const g = el('div', 'k-grid', null, { top: px(y, H), left: '50%', transform: 'translate(-50%,-50%)', gridTemplateColumns: `repeat(${items.length}, ${w}px)` });
      g.innerHTML = items.map((it, i) => `<div class="k-card"><div class="ico" style="background:${k.color(it.color ?? i)}">${it.icon || ''}</div><h3 style="font-size:${size}px">${it.title}</h3>${it.body ? `<p style="font-size:${Math.round(size * 0.7)}px">${it.body}</p>` : ''}</div>`).join('');
      g.querySelectorAll('.ico svg').forEach(sv => { sv.setAttribute('width', 30); sv.setAttribute('height', 30); sv.style.stroke = '#061022'; });
      g.querySelectorAll('.k-card').forEach((c, i) => tl.fromTo(c, { opacity: 0, y: 60, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.8 }, at + i * step));
      exitEl(g, out); return g;
    },
    // call to action: big line + pill button + url
    cta(line, { at = 0.4, out = null, button = 'Get started', url = null, y = 0.5, size = 96, color = 0 } = {}) {
      const box = el('div', 'k-cta', `<div class="line" style="font-size:${size}px">${splitWords(line)}</div><div class="btn" style="background:${k.color(color)}">${button}</div>` + (url ? `<div class="url">${url}</div>` : ''),
        { top: px(y, H), left: 0, right: 0, transform: 'translateY(-50%)' });
      revealWords(box, at);
      tl.fromTo(box.querySelector('.btn'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(2)' }, at + 0.7);
      if (url) tl.fromTo(box.querySelector('.url'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6 }, at + 1.0);
      exitEl(box, out); return box;
    },
    // full-frame colour flash / wipe for beat-synced launch cuts
    flash(at, { color = null, dur = 0.35 } = {}) {
      const f = el('div', 'k-flash', null, { background: color || k.color(0), opacity: 0 });
      tl.fromTo(f, { opacity: 0.85 }, { opacity: 0, duration: dur, ease: 'power2.out', immediateRender: false }, at);
    },

    finalize() {
      // brand + scene progress
      if (o.brand?.name) el('div', 'k-brand', o.brand.name);
      if (o.sceneCount > 1 && o.progress !== false) el('div', 'k-progress', Array.from({ length: o.sceneCount }, (_, i) => `<i class="${i <= o.sceneIndex ? 'on' : ''}"></i>`).join(''));
      // dip transitions inside this scene's file
      const fd = document.getElementById('fade');
      if (o.fadeIn > 0) tl.fromTo(fd, { opacity: 1 }, { opacity: 0, duration: o.fadeIn, ease: 'power1.out' }, 0); else fd.style.opacity = 0;
      if (o.fadeOut > 0) tl.to(fd, { opacity: 1, duration: o.fadeOut, ease: 'power1.in' }, D - o.fadeOut);
      tl.set({}, {}, D);
    },
  };

  // captions
  const capSpan = document.querySelector('#captions span'); const caps = o.captions || [];
  frameFns.push(t => { const c = caps.find(c => t >= c.start && t < c.end); const txt = c ? c.text : ''; if (capSpan.textContent !== txt) capSpan.textContent = txt; });

  const asyncFns = [];   // per-frame steps that must finish before compositing (video seeks)
  window.__seek = async (t) => {
    tl.time(Math.min(t, D));
    for (const f of frameFns) f(t);
    if (asyncFns.length) await Promise.all(asyncFns.map(f => f(t)));
    applyRig(t);
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    for (const f of postFns) f(t);   // labels: after camera is placed
    composer.render();
    return true;
  };
  window.__kit = k;
  return k;
}
