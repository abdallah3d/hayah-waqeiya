// An old city (saved before 5.1–6.1 added their fields) still opens and runs.
import { open, newCity, checker } from './lib.mjs';
const { b, p, errs } = await open();
const { fails, check } = checker();
await newCity(p);
const r = await p.evaluate(async () => {
  const w = __hw.world; w.money = 2e5;
  const rd = []; for (let x = 2; x <= 20; x++) rd.push({ x, z: 8 }); w.addRoads(rd); w.roadsChanged();
  w.place('center', 4, 9, { free: true, stage: 4, lv: 3 });
  for (let x = 7; x <= 19; x += 2) w.place(x % 4 ? 'house' : 'palmfarm', x, 9, { free: true, stage: x % 3 ? 4 : 1 });
  __hw.econ.recompute(); __hw.fast(20);
  const d = w.serialize();
  for (const k of ['gov', 'hands', 'civic', 'terr']) delete d[k];
  if (d.trade) for (const k of ['px', 'was', 'con', 'offer', 'pxDay', 'offerDay', 'conSeq', 'conDone', 'mkt']) delete d.trade[k];
  for (const bb of d.buildings) { delete bb.mg; }
  d.v = Math.min(d.v, 30);
  const o = { v: d.v };
  try { w.load(d); o.loaded = true; } catch (e) { o.err = e.message; }
  try { for (let i = 0; i < 80; i++) { __hw.fast(2.4); if (i % 20 === 0) await new Promise((f) => setTimeout(f, 0)); } o.ran = true; } catch (e) { o.err2 = e.message; }
  o.money = w.money; o.gov = w.gov; o.px = w.trade && w.trade.px ? Object.keys(w.trade.px).length : -1; o.hands = w.hands;
  __hw.ui.h.openOrders(); await new Promise((f) => setTimeout(f, 300)); o.orders = !!document.querySelector('#ordersBody'); __hw.ui.close('orders');
  __hw.ui.h.openCivic(); await new Promise((f) => setTimeout(f, 300)); o.civic = document.querySelectorAll('#civicBody .cv-gov').length; __hw.ui.close('civic');
  return o;
});
check('an old save opens, runs a day, and the new panels work on it', r.loaded && r.ran && Number.isFinite(r.money) && r.gov && r.px === 5 && r.civic === 2, r);
check('no errors', errs.length === 0, errs);
console.log(fails.length ? fails.length + ' FAILED' : 'all passed');
await b.close(); process.exit(fails.length ? 1 : 0);
