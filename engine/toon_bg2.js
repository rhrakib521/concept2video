// toon_bg2.js — extra flat-illustration backgrounds for the toon engine (2040x1160 incl. overscan).
// Loaded by toon.js:  Object.assign(BG, (await import('./toon_bg2.js')).default(H))  where H = { svgWrap, lg, rg, cloud, stars, shade, INK, BW, BH }.
// Options:  time: 'day' | 'dusk' | 'night'  (most),  solar: true  (paddy / rooftop).
export default function (H) {
  const { svgWrap, lg, rg, cloud, stars, shade, INK, BW, BH } = H;
  const skyDefs = (id, t) => t === 'night' ? lg(id, [[0, '#26236b'], [0.6, '#5a3f98'], [1, '#c8608f']])
    : t === 'dusk' ? lg(id, [[0, '#5b4fb0'], [0.55, '#e98a8a'], [1, '#ffc27a']])
    : lg(id, [[0, '#62b8ff'], [0.7, '#bfe6ff'], [1, '#eaf7ff']]);
  const sun = (t, x, y, r = 90) => t === 'night'
    ? `<circle cx="${x}" cy="${y}" r="70" fill="#fff4d6" stroke="${INK}" stroke-width="5"/>`
    : `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#sunG)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${t === 'dusk' ? '#ff9f43' : '#ffd23f'}" stroke="${INK}" stroke-width="5"/>`;
  const sunDef = rg('sunG', [[0, '#fff3c4'], [1, '#ffd23f', 0]]);
  const palm = (x, y, sc, c = '#4aa35a') => `<g transform="translate(${x},${y}) scale(${sc})"><path d="M-10,0 Q10,-200 30,-380 L46,-378 Q30,-200 12,0 Z" fill="#a8703f" stroke="${INK}" stroke-width="5"/>${[-150, -100, -40, 20, 80, 140].map(a => `<path d="M38,-380 Q${38 + Math.cos(a * Math.PI / 180) * 90},${-380 + Math.sin(a * Math.PI / 180) * 60 - 60} ${38 + Math.cos(a * Math.PI / 180) * 170},${-380 + Math.sin(a * Math.PI / 180) * 110} Q${38 + Math.cos(a * Math.PI / 180) * 100},${-380 + Math.sin(a * Math.PI / 180) * 40 - 20} 38,-376 Z" fill="${c}" stroke="${INK}" stroke-width="4"/>`).join('')}</g>`;
  const win = (x, y, w, h, on) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${on ? '#ffe28a' : '#9fd0ff'}" stroke="${INK}" stroke-width="3"/>`;

  return {
    // rice field with irrigation canal and a pump hut: opts time, solar
    paddy(o, rand) {
      const t = o.time || 'day', dusk = t === 'dusk';
      let s = `<rect width="${BW}" height="${BH}" fill="url(#pk)"/>` + sun(t, 1560, 230) + (t === 'night' ? stars(rand, 90, 420) : cloud(320, 170, 1) + cloud(1000, 120, 0.7) + cloud(1800, 260, 0.8));
      s += `<path d="M0,520 Q420,440 900,500 T2040,470 L2040,600 L0,600 Z" fill="${dusk ? '#3f7a5a' : '#6fbf73'}" stroke="${INK}" stroke-width="5"/>`;
      s += `<path d="M0,560 L2040,540 L2040,1160 L0,1160 Z" fill="${dusk ? '#5da36a' : '#8bd36b'}" stroke="${INK}" stroke-width="5"/>`;
      for (let i = 0; i < 12; i++) { const y = 600 + i * 48 + i * i * 1.6; s += `<path d="M0,${y} Q1020,${y - 18} 2040,${y}" fill="none" stroke="${dusk ? '#3f8a52' : '#58b55a'}" stroke-width="${3 + i * 0.5}" opacity=".8"/>`; }
      for (let i = 0; i < 70; i++) { const y = 620 + rand() * 500, x = rand() * BW, h = 18 + (y - 600) / 14; s += `<path d="M${x},${y} q-4,-${h} -10,-${h + 6} M${x},${y} q2,-${h} 8,-${h + 4}" stroke="${dusk ? '#e0c25a' : '#f2d13d'}" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
      s += `<path d="M0,1000 Q700,900 1500,960 T2040,930 L2040,1050 Q1400,1020 700,1010 T0,1100 Z" fill="${dusk ? '#7a8fd6' : '#7fd0ff'}" stroke="${INK}" stroke-width="5"/><path d="M300,990 q50,-14 100,0 M1100,960 q50,-14 100,0" stroke="#fff" stroke-width="5" fill="none"/>`;
      s += `<g transform="translate(1560,640)"><rect x="-110" y="-120" width="220" height="120" fill="#d9b07a" stroke="${INK}" stroke-width="6"/><path d="M-135,-110 L0,-200 L135,-110 Z" fill="#9aa8bf" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><rect x="-26" y="-80" width="52" height="80" fill="#8a5a32" stroke="${INK}" stroke-width="5"/>${o.solar ? `<path d="M-95,-186 L-60,-250 L100,-250 L140,-186 Z" fill="#2b4fa8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-30,-248 L-45,-190 M20,-248 L15,-190 M70,-248 L80,-190" stroke="#8fb4ff" stroke-width="4"/>` : ''}</g>`;
      s += palm(180, 700, 0.9) + palm(1880, 720, 1);
      return svgWrap(s, skyDefs('pk', t) + sunDef);
    },
    // river with a wooden boat (নৌকা) and far bank
    river(o, rand) {
      const t = o.time || 'day';
      let s = `<rect width="${BW}" height="${BH}" fill="url(#rk)"/>` + sun(t, 400, 240) + (t === 'night' ? stars(rand, 90, 420) : cloud(900, 160, 1) + cloud(1600, 240, 0.8));
      s += `<path d="M0,560 Q500,520 1000,560 T2040,540 L2040,640 L0,640 Z" fill="${t === 'night' ? '#2f5d4a' : '#5fbf6e'}" stroke="${INK}" stroke-width="5"/>` + palm(1450, 590, 0.7) + palm(1700, 580, 0.6) + palm(260, 600, 0.65);
      s += `<rect y="620" width="${BW}" height="540" fill="${t === 'dusk' ? '#8a9be0' : '#4fb8f0'}" stroke="${INK}" stroke-width="5"/>`;
      for (let i = 0; i < 16; i++) { const y = 660 + i * 30, x = rand() * 1800; s += `<path d="M${x},${y} q40,-14 80,0 q40,14 80,0" stroke="#fff" stroke-width="5" fill="none" opacity=".75"/>`; }
      s += `<g transform="translate(1000,860)"><path d="M-300,0 Q-250,70 -130,76 L130,76 Q250,70 300,0 Q0,30 -300,0 Z" fill="#a8703f" stroke="${INK}" stroke-width="7"/><path d="M-250,12 Q0,40 250,12" stroke="#7a4a2a" stroke-width="6" fill="none"/><path d="M-20,0 L-20,-260" stroke="${INK}" stroke-width="9"/><path d="M-14,-250 Q150,-170 190,-30 L-14,-30 Z" fill="#fff4e0" stroke="${INK}" stroke-width="6"/><path d="M-30,-250 Q-170,-160 -190,-30 L-30,-30 Z" fill="#ffd23f" stroke="${INK}" stroke-width="6"/></g>`;
      s += `<path d="M0,1060 Q500,1000 1000,1050 T2040,1020 L2040,1160 L0,1160 Z" fill="#79c96b" stroke="${INK}" stroke-width="5"/>`;
      return svgWrap(s, skyDefs('rk', t) + sunDef);
    },
    // busy market street (বাজার): striped awnings, crates, hanging bulbs
    bazaar(o, rand) {
      const t = o.time || 'day', cols = ['#e94f4f', '#ffd23f', '#5ec8ff', '#7be08a', '#ff9f43', '#b18cff'];
      let s = `<rect width="${BW}" height="${BH}" fill="url(#bk)"/>` + (t === 'night' ? stars(rand, 60, 200) : cloud(320, 120, 0.7) + cloud(1700, 100, 0.6));
      for (let i = 0; i < 5; i++) { const x = 40 + i * 420, h = 340 + (i * 53) % 120; s += `<rect x="${x}" y="${420 - h / 3}" width="390" height="${h}" fill="${['#f4c98b', '#e9a8a0', '#b6d8f2', '#cfe6a8', '#f2d6a2'][i]}" stroke="${INK}" stroke-width="6"/>${[0, 1, 2].map(c => win(x + 40 + c * 110, 450 - h / 3 + 20, 70, 90, t === 'night')).join('')}`; }
      s += `<rect y="760" width="${BW}" height="400" fill="${t === 'night' ? '#7a6a8a' : '#d9c39a'}" stroke="${INK}" stroke-width="6"/>`;
      for (let i = 0; i < 4; i++) {
        const x = 90 + i * 480, c = cols[(i * 2 + 1) % cols.length], c2 = cols[(i * 3) % cols.length];
        s += `<rect x="${x}" y="560" width="400" height="260" fill="#c98d5a" stroke="${INK}" stroke-width="6"/>`;
        for (let j = 0; j < 8; j++) s += `<path d="M${x + j * 50},470 L${x + j * 50 + 50},470 L${x + j * 50 + 60},560 L${x + j * 50 - 10},560 Z" fill="${j % 2 ? c : '#fff'}" stroke="${INK}" stroke-width="4"/>`;
        s += `<rect x="${x - 10}" y="450" width="420" height="26" rx="6" fill="${c2}" stroke="${INK}" stroke-width="5"/>`;
        s += `<rect x="${x + 20}" y="740" width="360" height="90" fill="#8a5a32" stroke="${INK}" stroke-width="5"/>` + [0, 1, 2, 3, 4, 5, 6].map(j => `<circle cx="${x + 50 + j * 48}" cy="720" r="26" fill="${cols[(i + j) % cols.length]}" stroke="${INK}" stroke-width="4"/>`).join('');
        s += `<path d="M${x + 200},476 L${x + 200},520" stroke="${INK}" stroke-width="4"/><circle cx="${x + 200}" cy="530" r="16" fill="#fff6c4" stroke="${INK}" stroke-width="4"/>`;
      }
      return svgWrap(s, skyDefs('bk', t));
    },
    // city skyline with a road
    city(o, rand) {
      const t = o.time || 'day';
      let s = `<rect width="${BW}" height="${BH}" fill="url(#ck)"/>` + sun(t, 1700, 220, 80) + (t === 'night' ? stars(rand, 100, 420) : cloud(400, 160, 0.9) + cloud(1200, 110, 0.7));
      const pal = t === 'night' ? ['#3c3f7a', '#4b4e94', '#5b5fae'] : ['#9ab4e0', '#b9c8ea', '#8da7d8', '#c9d6f0'];
      for (let x = -40, i = 0; x < BW; i++) { const w = 130 + (i * 47) % 110, h = 260 + (i * 97) % 380; s += `<rect x="${x}" y="${760 - h}" width="${w}" height="${h}" fill="${pal[i % pal.length]}" stroke="${INK}" stroke-width="5"/>`; for (let wy = 780 - h; wy < 720; wy += 56) for (let wx = x + 18; wx < x + w - 30; wx += 44) s += `<rect x="${wx}" y="${wy}" width="24" height="30" rx="3" fill="${t === 'night' && (wx * wy) % 3 ? '#ffe28a' : '#e6f4ff'}" stroke="${INK}" stroke-width="2"/>`; x += w + 10; }
      s += `<rect y="760" width="${BW}" height="400" fill="#6b6f85" stroke="${INK}" stroke-width="6"/><rect y="760" width="${BW}" height="40" fill="#c9cde0" stroke="${INK}" stroke-width="5"/>`;
      for (let x = 20; x < BW; x += 220) s += `<rect x="${x}" y="960" width="120" height="14" rx="6" fill="#ffd23f"/>`;
      return svgWrap(s, skyDefs('ck', t) + sunDef);
    },
    // home interior (ঘর): window, wall clock, sofa, table lamp
    home(o, rand) {
      const t = o.time || 'day';
      let s = `<rect width="${BW}" height="${BH}" fill="${t === 'night' ? '#e8c9a0' : '#ffe9c7'}"/><rect y="880" width="${BW}" height="280" fill="#c98d5a" stroke="${INK}" stroke-width="6"/>`;
      for (let x = 0; x < BW; x += 170) s += `<path d="M${x},880 L${x - 40},1160" stroke="#a8663a" stroke-width="5"/>`;
      s += `<g transform="translate(1450,420)"><rect x="-210" y="-210" width="420" height="380" rx="10" fill="${t === 'night' ? '#26236b' : '#9fd8ff'}" stroke="${INK}" stroke-width="8"/>${t === 'night' ? [[-110,-140],[80,-120],[-60,60],[120,40],[-150,-30]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff4d6"/>`).join('') + `<circle cx="90" cy="-90" r="40" fill="#fff4d6" stroke="${INK}" stroke-width="5"/>` : `<circle cx="90" cy="-90" r="46" fill="#ffd23f" stroke="${INK}" stroke-width="5"/>`}<path d="M0,-210 L0,170 M-210,-20 L210,-20" stroke="${INK}" stroke-width="8"/><path d="M-250,-230 Q-190,-60 -250,160 L-170,160 Q-210,-60 -170,-230 Z" fill="#ff7eb6" stroke="${INK}" stroke-width="6"/><path d="M250,-230 Q190,-60 250,160 L170,160 Q210,-60 170,-230 Z" fill="#ff7eb6" stroke="${INK}" stroke-width="6"/></g>`;
      s += `<g transform="translate(520,330)"><circle r="92" fill="#fff" stroke="${INK}" stroke-width="8"/><path d="M0,0 L0,-58 M0,0 L40,18" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><circle r="8" fill="${INK}"/></g>`;
      s += `<g transform="translate(560,860)"><rect x="-330" y="-190" width="660" height="150" rx="40" fill="#5ec8ff" stroke="${INK}" stroke-width="7"/><rect x="-380" y="-130" width="130" height="170" rx="40" fill="#3aa8e8" stroke="${INK}" stroke-width="7"/><rect x="250" y="-130" width="130" height="170" rx="40" fill="#3aa8e8" stroke="${INK}" stroke-width="7"/><rect x="-330" y="-90" width="660" height="110" rx="26" fill="#7fd4ff" stroke="${INK}" stroke-width="7"/><circle cx="-120" cy="-100" r="40" fill="#ffd23f" stroke="${INK}" stroke-width="5"/></g>`;
      s += `<g transform="translate(1580,860)"><rect x="-180" y="-130" width="360" height="30" rx="8" fill="#a8663a" stroke="${INK}" stroke-width="7"/><rect x="-150" y="-100" width="26" height="130" fill="#8a5a32" stroke="${INK}" stroke-width="6"/><rect x="124" y="-100" width="26" height="130" fill="#8a5a32" stroke="${INK}" stroke-width="6"/><path d="M-30,-130 L-20,-230 L50,-230 L60,-130 Z" fill="#ffd23f" stroke="${INK}" stroke-width="6"/><circle cx="15" cy="-190" r="90" fill="#ffe28a" opacity=".35"/></g>`;
      return svgWrap(s);
    },
    // rooftop (ছাদ): water tank, clothesline, skyline; opts time, solar
    rooftop(o, rand) {
      const t = o.time || 'day';
      let s = `<rect width="${BW}" height="${BH}" fill="url(#tk)"/>` + sun(t, 1500, 240) + (t === 'night' ? stars(rand, 100, 420) : cloud(400, 180, 0.9) + cloud(1100, 120, 0.7));
      for (let x = 0, i = 0; x < BW; i++) { const w = 110 + (i * 61) % 100, h = 120 + (i * 83) % 240; s += `<rect x="${x}" y="${700 - h}" width="${w}" height="${h}" fill="${['#b4c3e8', '#c9d2ee', '#a6b6e0'][i % 3]}" stroke="${INK}" stroke-width="4"/>`; x += w + 6; }
      s += `<rect y="700" width="${BW}" height="460" fill="#cfd3dd" stroke="${INK}" stroke-width="7"/><rect y="700" width="${BW}" height="36" fill="#a3a8b8" stroke="${INK}" stroke-width="6"/>`;
      s += `<g transform="translate(300,700)"><rect x="-90" y="-250" width="180" height="250" rx="16" fill="#3aa8e8" stroke="${INK}" stroke-width="7"/><rect x="-100" y="-270" width="200" height="34" rx="12" fill="#2b87c4" stroke="${INK}" stroke-width="6"/><path d="M-60,0 L-70,60 M60,0 L70,60" stroke="${INK}" stroke-width="8"/></g>`;
      s += `<path d="M700,420 L1500,430" stroke="${INK}" stroke-width="5"/><path d="M700,420 L700,700 M1500,430 L1500,700" stroke="${INK}" stroke-width="9"/>` + [0, 1, 2].map(i => `<path d="M${850 + i * 200},424 L${830 + i * 200},520 L${930 + i * 200},520 L${910 + i * 200},425 Z" fill="${['#ff7eb6', '#ffd23f', '#7be08a'][i]}" stroke="${INK}" stroke-width="4"/>`).join('');
      if (o.solar) s += `<g transform="translate(1500,780)"><path d="M-300,0 L-240,-170 L260,-170 L330,0 Z" fill="#2b4fa8" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>${[-150, -20, 110, 230].map(x => `<path d="M${x},-168 L${x * 1.14},0" stroke="#8fb4ff" stroke-width="4"/>`).join('')}<path d="M-270,-85 L295,-85" stroke="#8fb4ff" stroke-width="4"/><path d="M-100,0 L-100,40 M120,0 L120,40" stroke="${INK}" stroke-width="9"/></g>`;
      return svgWrap(s, skyDefs('tk', t) + sunDef);
    },
    // apartment building seen from the street (ভবন): opts time, solar (panels on the roof), floors (default 6)
    apartment(o, rand) {
      const t = o.time || 'day', floors = Math.min(7, o.floors || 6), night = t === 'night';
      let s = `<rect width="${BW}" height="${BH}" fill="url(#ak)"/>` + sun(t, 340, 230, 80) + (night ? stars(rand, 90, 400) : cloud(1500, 150, 0.9) + cloud(800, 100, 0.6));
      for (let i = 0, x = -30; x < BW; i++) { const w = 120 + (i * 53) % 90, h = 200 + (i * 79) % 260; s += `<rect x="${x}" y="${900 - h}" width="${w}" height="${h}" fill="${night ? '#4b4e94' : ['#b9c8ea', '#a6b6e0', '#c9d6f0'][i % 3]}" stroke="${INK}" stroke-width="4" opacity=".85"/>`; x += w + 12; }
      const bw = 620, bh = floors * 95, bx = 710, by = 900 - bh;
      s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${night ? '#d9a77a' : '#f2c58f'}" stroke="${INK}" stroke-width="8"/>`;
      for (let f = 0; f < floors; f++) for (let c = 0; c < 4; c++) { const lit = night ? (f * 7 + c * 3) % 3 !== 0 : false; s += `<rect x="${bx + 40 + c * 142}" y="${by + 18 + f * 95}" width="86" height="62" rx="5" fill="${lit ? '#ffe28a' : '#9fd8ff'}" stroke="${INK}" stroke-width="4"/><path d="M${bx + 40 + c * 142},${by + 49 + f * 95} L${bx + 126 + c * 142},${by + 49 + f * 95}" stroke="${INK}" stroke-width="3"/>`; }
      s += `<rect x="${bx - 14}" y="${by - 26}" width="${bw + 28}" height="30" fill="#c9cde0" stroke="${INK}" stroke-width="7"/>`;
      s += `<g transform="translate(${bx + 70},${by - 26})"><rect x="0" y="-110" width="120" height="110" rx="10" fill="#3aa8e8" stroke="${INK}" stroke-width="6"/><rect x="-8" y="-124" width="136" height="24" rx="8" fill="#2b87c4" stroke="${INK}" stroke-width="5"/></g>`;
      if (o.solar) for (let i = 0; i < 3; i++) s += `<g transform="translate(${bx + 250 + i * 118},${by - 28})"><path d="M-48,0 L-30,-84 L56,-84 L66,0 Z" fill="#2b4fa8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-18,-82 L-26,0 M18,-82 L14,0 M40,-82 L44,0 M-39,-42 L61,-42" stroke="#8fb4ff" stroke-width="3"/></g>` + (night ? '' : '');
      s += `<rect x="${bx + bw / 2 - 50}" y="${900 - 120}" width="100" height="120" fill="#8a5a32" stroke="${INK}" stroke-width="6"/><circle cx="${bx + bw / 2 + 30}" cy="${900 - 60}" r="7" fill="#ffd23f"/>`;
      s += `<rect y="900" width="${BW}" height="260" fill="${night ? '#6b6f85' : '#79c96b'}" stroke="${INK}" stroke-width="6"/><rect y="960" width="${BW}" height="200" fill="#6b6f85" stroke="${INK}" stroke-width="6"/>`;
      for (let x = 30; x < BW; x += 230) s += `<rect x="${x}" y="1050" width="120" height="14" rx="6" fill="#ffd23f"/>`;
      return svgWrap(s, skyDefs('ak', t) + sunDef);
    },
    // aerial view of a neighbourhood (ছাদের ওপর থেকে): rooftops as a grid with lanes; opts solar:true puts panels on most roofs, time
    aerial(o, rand) {
      const t = o.time || 'day', night = t === 'night';
      let s = `<rect width="${BW}" height="${BH}" fill="${night ? '#5b5f7e' : '#9fb0c8'}"/>`;
      s += `<rect y="540" width="${BW}" height="90" fill="#6b6f85"/><rect x="560" width="90" height="${BH}" fill="#6b6f85"/><rect x="1400" width="90" height="${BH}" fill="#6b6f85"/>` + [0, 1].map(i => Array.from({ length: 12 }, (_, j) => `<rect x="${20 + j * 170}" y="${580 + i * 0}" width="90" height="10" rx="5" fill="#ffd23f" opacity=".8"/>`).join('')).join('').slice(0, 0);
      const roofs = ['#e9b77a', '#d98b7a', '#cfd6e8', '#b9d98b', '#e9d28b', '#9fd0e8'];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        const x0 = [20, 700, 1530, 1530][c] - (c === 3 ? 0 : 0), colW = [510, 640, 450, 0][c]; if (!colW) continue;
        for (let rr = 0; rr < 2; rr++) for (let cc = 0; cc < (c === 1 ? 3 : 2); cc++) {
          const w = colW / (c === 1 ? 3 : 2) - 24, h = (r === 0 ? 470 : 480) / 2 - 24, x = x0 + cc * (w + 24) + 6, y = (r === 0 ? 30 : 660) + rr * (h + 24);
          const col = roofs[(r * 5 + c * 3 + rr * 2 + cc) % roofs.length];
          s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${col}" stroke="${INK}" stroke-width="6"/><rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" rx="4" fill="none" stroke="${shade(col, -0.2)}" stroke-width="4"/>`;
          if (o.solar && (r + c + rr + cc) % 3 !== 1) { const pw = (w - 56) / 2, ph = h - 70; for (let p = 0; p < 2; p++) s += `<rect x="${x + 22 + p * (pw + 12)}" y="${y + 30}" width="${pw}" height="${ph}" fill="#2b4fa8" stroke="${INK}" stroke-width="4"/><path d="M${x + 22 + p * (pw + 12) + pw / 2},${y + 30} L${x + 22 + p * (pw + 12) + pw / 2},${y + 30 + ph} M${x + 22 + p * (pw + 12)},${y + 30 + ph / 2} L${x + 22 + p * (pw + 12) + pw},${y + 30 + ph / 2}" stroke="#8fb4ff" stroke-width="3"/>`; }
          else s += `<rect x="${x + w - 62}" y="${y + 24}" width="36" height="36" fill="#3aa8e8" stroke="${INK}" stroke-width="4"/>`;
        }
      }
      return svgWrap(s);
    },
    // classroom (স্কুল): green board, desks, windows
    school(o, rand) {
      let s = `<rect width="${BW}" height="${BH}" fill="#fff1cf"/><rect y="900" width="${BW}" height="260" fill="#d9a066" stroke="${INK}" stroke-width="6"/>`;
      s += `<rect x="360" y="170" width="1320" height="520" rx="16" fill="#2f7d5f" stroke="${INK}" stroke-width="9"/><rect x="340" y="680" width="1360" height="26" fill="#a8703f" stroke="${INK}" stroke-width="6"/>`;
      s += `<g transform="translate(150,420)">${win(-110, -170, 220, 300, false)}<path d="M0,-170 L0,130 M-110,-20 L110,-20" stroke="${INK}" stroke-width="6"/></g><g transform="translate(1890,420)">${win(-110, -170, 220, 300, false)}<path d="M0,-170 L0,130 M-110,-20 L110,-20" stroke="${INK}" stroke-width="6"/></g>`;
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 300 + i * 440 + r * 120, y = 830 + r * 110, sc = 1 + r * 0.25; s += `<g transform="translate(${x},${y}) scale(${sc})"><rect x="-110" y="-70" width="220" height="24" rx="6" fill="#e9b77a" stroke="${INK}" stroke-width="6"/><path d="M-90,-46 L-96,50 M90,-46 L96,50" stroke="${INK}" stroke-width="8"/></g>`; }
      s += `<g transform="translate(1000,130)"><rect x="-90" y="-50" width="180" height="70" rx="10" fill="#fff" stroke="${INK}" stroke-width="6"/><circle r="26" cx="0" cy="-15" fill="#e94f4f"/></g>`;
      return svgWrap(s);
    },
    _icons: {
      panel: `<svg viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg"><polygon points="14,80 30,16 112,16 100,80" fill="#2b4fa8" stroke="#2a2140" stroke-width="5" stroke-linejoin="round"/><g stroke="#8fb4ff" stroke-width="2.5"><path d="M24,48 L106,48"/><path d="M52,16 L45,80 M80,16 L76,80"/></g><circle cx="22" cy="14" r="9" fill="#ffd23f" stroke="#2a2140" stroke-width="3"/><rect x="52" y="80" width="12" height="14" fill="#2a2140"/></svg>`,
      meter: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="14" y="8" width="72" height="84" rx="14" fill="#e9eef6" stroke="#2a2140" stroke-width="5"/><circle cx="50" cy="40" r="24" fill="#fff" stroke="#2a2140" stroke-width="4"/><path d="M50,40 L64,26" stroke="#e63946" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="40" r="3.5" fill="#2a2140"/><rect x="30" y="68" width="40" height="14" rx="3" fill="#2a2140"/><text x="50" y="79" text-anchor="middle" font-family="monospace" font-size="11" fill="#7be08a">0042</text></svg>`,
      contract: `<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg"><path d="M16,6 L72,6 L88,22 L88,104 L16,104 Z" fill="#fffaf0" stroke="#2a2140" stroke-width="5" stroke-linejoin="round"/><path d="M72,6 L72,22 L88,22" fill="#e9dfc8" stroke="#2a2140" stroke-width="4"/><g stroke="#8a8f9c" stroke-width="4" stroke-linecap="round"><path d="M28,38 L74,38 M28,52 L74,52 M28,66 L60,66"/></g><path d="M30,88 q10,-14 18,0 t18,-4" fill="none" stroke="#2a56c6" stroke-width="3.5" stroke-linecap="round"/><circle cx="72" cy="86" r="12" fill="#e63946" stroke="#2a2140" stroke-width="3.5"/><path d="M66,86 l5,5 l9,-10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>`,
      inverter: `<svg viewBox="0 0 110 90" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="90" height="62" rx="10" fill="#cfd6e8" stroke="#2a2140" stroke-width="5"/><rect x="22" y="22" width="40" height="22" rx="4" fill="#1f2a44" stroke="#2a2140" stroke-width="3"/><path d="M26,34 q5,-9 10,0 t10,0 t10,0" fill="none" stroke="#7be08a" stroke-width="3"/><circle cx="78" cy="30" r="5" fill="#7be08a" stroke="#2a2140" stroke-width="2"/><circle cx="90" cy="30" r="5" fill="#ffd23f" stroke="#2a2140" stroke-width="2"/><g stroke="#2a2140" stroke-width="4" stroke-linecap="round"><path d="M28,72 L28,84 M55,72 L55,84 M82,72 L82,84"/></g></svg>`,
    },
  };
}
