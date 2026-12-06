export default async function (k) {
  const { cue } = k;
  k.camSet([0, 0, 16], [0, 0, 0]);
  k.headline('Every order, *one place*', { at: 0.2, y: 0.1 });
  const scr = k.screen('/examples/saas-screens/assets/orders.png', { at: 0.3, w: 0.62, x: 0.5, y: 0.56, url: 'app.periscale.com' });
  k.chip('Real-time', { at: 1.0, x: 0.14, y: 0.42 });
  k.chip('Multi-channel', { at: 1.3, x: 0.86, y: 0.62 });
  k.zoom(scr, cue(1), { x: 0.9, y: 0.36, scale: 1.8, dur: 1.2 });
  k.spot(scr, { at: cue(1, 1.0), out: 5.8, x: 0.91, y: 0.363, w: 0.07, h: 0.06, label: 'Accept' });
}
