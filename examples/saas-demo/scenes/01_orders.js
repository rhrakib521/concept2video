// Product demo: recorded footage pinned to the narration with anchors; zooms + spotlight from the recorded action log.
export default async function (k) {
  const { cue } = k;
  const meta = await (await fetch('/projects/saas-demo/footage/orders.json')).json();
  const m = meta.marks, clicks = meta.cursor.filter(c => c.click);
  const search = clicks[0], accept = clicks[clicks.length - 1];       // last click in the recording is Accept
  k.dust({ count: 700, opacity: 0.3 });
  k.grid({ y: -3, opacity: 0.12 });
  k.camSet([0, 0, 16], [0, 0, 0]);

  // footage ↔ narration: hover KPIs during line 1, type during line 2, click Accept at line 3
  const anchors = [
    { t: cue(0, 0.2), v: 0 },
    { t: cue(1, 0.2), v: m.kpis }, { t: cue(1, 1.4), v: m.kpis },                 // hold on the KPI hover
    { t: cue(2, 0.4), v: m.kpis + 0.2 }, { t: cue(2, 0.4) + (m.filtered - m.kpis - 0.2), v: m.filtered }, // typing at real speed
    { t: cue(3, -0.3), v: m.filtered + 0.4 }, { t: cue(3, 1.2), v: m.accepted + 0.3 },  // Accept click lands on line 3
    { t: cue(3, 3.0), v: m.accepted + 2.1 },
  ];
  const scr = k.screen('/projects/saas-demo/footage/orders.mp4', { at: cue(0, 0.2), w: 0.6, x: 0.56, y: 0.52, url: 'app.mita.ai/orders', cursor: meta.cursor, anchors });
  k.headline('Orders,<br>all in one place', { at: cue(0, 0.1), out: cue(1, 1.0), x: 0.05, y: 0.1, size: 40, maxWidth: 340 });

  // zoom to the search box while typing, back out once filtered
  const tType = k.clipAt(scr, m.kpis + 0.2), tFilt = k.clipAt(scr, m.filtered);
  k.zoom(scr, tType - 0.6, { x: search.x, y: search.y, scale: 1.9, dur: 0.9 });
  k.chip('Type to filter', { at: tType, out: tFilt + 0.6, x: 0.56, y: 0.1, color: 0, size: 28 });
  k.zoom(scr, tFilt + 0.5, { x: 0.5, y: 0.5, scale: 1.0, dur: 0.9 });

  // spotlight the Accept button (position from the recorded click), zoom in, then widen to show the toast
  const tClick = k.clipAt(scr, accept.t);
  k.zoom(scr, tClick - 1.3, { x: accept.x, y: accept.y, scale: 1.7, dur: 0.9 });
  k.spot(scr, { at: tClick - 1.0, out: tClick + 0.3, x: accept.x, y: accept.y, w: 0.06, h: 0.05, color: 2, label: 'Accept' });
  k.zoom(scr, tClick + 0.4, { x: 0.82, y: 0.78, scale: 1.3, dur: 1.0 });
  k.chip('Kitchen notified', { at: tClick + 1.0, x: 0.56, y: 0.1, color: 3, size: 28 });
}
