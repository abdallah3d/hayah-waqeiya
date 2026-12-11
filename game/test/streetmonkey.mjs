// Walks, talks, enters and drives at random down in the street for a while, catching errors.
import { open, newCity, checker } from './lib.mjs';
const [W, H, N] = [+(process.argv[2] || 393), +(process.argv[3] || 727), +(process.argv[4] || 240)];
const { b, p, errs } = await open({ w: W, h: H });
const { fails, check } = checker();
await newCity(p);
await p.evaluate(() => {
  const w = __hw.world; w.money = 400000;
  const rd = []; for (let z = 1; z <= 22; z++) rd.push({ x: 6, z }, { x: 14, z }); for (let x = 1; x <= 22; x++) rd.push({ x, z: 6 }, { x, z: 14 });
  w.addRoads(rd); w.roadsChanged(); w.place('center', 8, 2, { free: true, stage: 4, lv: 4 });
  const T = ['house', 'apart', 'shops', 'mosque', 'park', 'school', 'police', 'clinic', 'workshop', 'grocery', 'hospital', 'market', 'mall', 'university'];
  let i = 0; for (const [x0, z0] of [[1, 7], [7, 7], [15, 7], [1, 15], [7, 15], [15, 15]]) for (let x = x0; x < x0 + 5; x += 2) for (let z = z0; z < z0 + 6; z += 3) w.place(T[i++ % T.length], x, z, { free: true, stage: 4 });
  __hw.econ.recompute(); __hw.fast(60); __hw.ui.h.street(true);
});
await p.waitForTimeout(2000);
let seed = 5; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const tally = {};
for (let i = 0; i < N; i++) {
  const n0 = errs.length;
  const r = rnd();
  let did;
  if (r < 0.45) { const a = rnd() * Math.PI * 2; await p.evaluate(([x, y]) => __hw.ui.h.stick(x, y), [Math.cos(a), Math.sin(a)]); await p.waitForTimeout(250 + rnd() * 500); await p.evaluate(() => __hw.ui.h.stick(0, 0)); did = 'walk'; }
  else if (r < 0.7) { did = await p.evaluate(() => { const e = document.getElementById('fpAct'); if (e && !e.hidden && e.textContent.trim()) { const t = e.textContent.trim(); e.click(); return 'act:' + t.split(' ')[0]; } return 'noact'; }); }
  else if (r < 0.82) { did = await p.evaluate(() => { const e = document.getElementById('fpCar'); if (e && !e.hidden) { const t = e.textContent.trim(); e.click(); return 'car:' + t.split(' ')[0]; } return 'nocar'; }); await p.waitForTimeout(600); }
  else if (r < 0.92) { did = await p.evaluate(() => { const e = document.getElementById('fpSay'); if (e && !e.hidden) { e.click(); return 'say'; } return 'nosay'; }); }
  else if (r < 0.96) { await p.evaluate(() => __hw.fast(4)); did = 'time'; }
  else { await p.evaluate(() => { __hw.ui.h.street(false); }); await p.waitForTimeout(500); await p.evaluate(() => __hw.ui.h.street(true)); await p.waitForTimeout(800); did = 'reenter'; }
  tally[did] = (tally[did] || 0) + 1;
  if (errs.length > n0) console.log('error at', i, did, errs.slice(n0));
}
await p.screenshot({ path: `/tmp/streetmonkey-${W}.png` });
console.log(JSON.stringify(tally));
check(`${N} random street moves at ${W}×${H} without errors`, errs.length === 0, [...new Set(errs)].slice(0, 5));
console.log(fails.length ? fails.length + ' FAILED' : 'all passed');
await b.close(); process.exit(fails.length ? 1 : 0);
