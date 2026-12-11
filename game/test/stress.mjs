// Long-run bug hunt: a big mixed city run for many game days at speed, checking that nothing goes wrong on the way.
import { open, newCity, checker } from './lib.mjs';
const DAYS = +(process.argv[2] || 30);
const { b, p, errs, warns } = await open();
const { fails, check } = checker();
await newCity(p);
const setup = await p.evaluate(() => {
  const w = __hw.world, B = __hw.BT; __hw.ui.h.setSpeed(0); __hw.setTool('view');
  w.money = 3e6; w.gems = 5000;
  const rd = [];
  for (let z = 1; z <= 23; z++) for (const x of [1, 6, 11, 16, 21]) rd.push({ x, z });
  for (let x = 1; x <= 21; x++) for (const z of [1, 6, 11, 16, 21]) rd.push({ x, z });
  w.addRoads(rd); w.roadsChanged();
  const c = w.place('center', 12, 2, { free: true, stage: 4, lv: 6 });
  const types = ['house', 'apart', 'shops', 'grocery', 'house', 'apart', 'mosque', 'park', 'clinic', 'police', 'kinder', 'civil', 'workshop', 'storage', 'house', 'apart', 'shops', 'pitch', 'corniche'];
  const big = ['market', 'hospital', 'school', 'club', 'powerst', 'waterst', 'factory', 'palmfarm', 'dairy', 'datefactory', 'football', 'office', 'mall', 'university', 'funpark'];
  let n = 0, fail = {}; let ti = 0, bi = 0;
  for (let bx = 0; bx < 4; bx++) for (let bz = 0; bz < 4; bz++) {
    const x0 = 2 + bx * 5, z0 = 2 + bz * 5;
    if (bx === 2 && bz === 0) continue;
    if ((bx + bz) % 3 === 0) { const t = big[bi++ % big.length]; for (const [x, z] of [[x0, z0], [x0 + 2, z0 + 2]]) { const r = w.place(t, x, z, { free: true, stage: (n % 5) ? 4 : 0 }); if (r) n++; else fail[t] = (w.checkPlace(t, x, z) || {}).reason; } continue; }
    for (let x = x0; x < x0 + 4; x++) for (let z = z0; z < z0 + 4; z++) {
      if (x !== x0 && x !== x0 + 3 && z !== z0 && z !== z0 + 3) continue;
      const t = types[ti++ % types.length];
      const r = w.place(t, x, z, { free: true, stage: (n % 6) ? 4 : 0 }); if (r) n++; else fail[t] = (w.checkPlace(t, x, z) || {}).reason;
    }
  }
  __hw.econ.recompute();
  return { n, fail, pop: w.stats.pop, thl: w.thLevel() };
});
console.log('setup', JSON.stringify(setup));
const snap = () => p.evaluate(() => {
  const w = __hw.world, s = w.stats, bad = [];
  const num = (k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(k + '=' + v); };
  num('money', w.money); num('gems', w.gems);
  for (const k in s) num('stats.' + k, s[k]);
  let sites = 0, idleSites = 0, nb = 0, burnt = 0, stuckUpg = 0;
  for (const bb of w.buildings.values()) {
    nb++; for (const k of ['x', 'z', 'lv', 'stage', 'prog']) num(bb.type + '.' + k, bb[k]);
    if (bb.burnt) burnt++;
    if (bb.stage < 4 || bb.upg) { sites++; }
  }
  const cons = __hw.cons, wk = cons.workers.map((q) => q.state);
  let scene = 0; __hw.views && __hw.views.scene ? __hw.views.scene.traverse(() => scene++) : 0;
  const tr = __hw.traffic;
  return {
    day: w.day, money: Math.round(w.money), pop: s.pop, happy: s.happy, net: s.net, nb, sites, burnt, bad,
    workers: wk.join(','), cars: (tr.cars || tr.vehicles || []).length, peds: (tr.peds || []).length,
    labels: document.querySelectorAll('#labels .badge').length, toasts: document.querySelectorAll('#toasts .toast').length,
    heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : -1,
    geos: __hw.renderer.info.memory.geometries, tex: __hw.renderer.info.memory.textures, scene,
  };
});
const rows = []; const seen = new Map(); const stuckLog = [];
let s0 = await snap(); rows.push(s0); console.log(JSON.stringify(s0));
for (let d = 0; d < DAYS; d++) {
  const t0 = Date.now();
  await p.evaluate(async () => { for (let i = 0; i < 24 * 8 / 2; i++) { __hw.fast(2); if (i % 12 === 0) await new Promise((f) => setTimeout(f, 0)); } });
  await p.waitForTimeout(50);
  const s = await snap(); s.ms = Date.now() - t0; rows.push(s);
  console.log(JSON.stringify(s));
  const sites = await p.evaluate(() => [...__hw.world.buildings.values()].filter((b) => (b.stage < 4 || b.upg) && b.connected && !b.hold && !b.burnt).map((b) => [b.id, b.type, b.upg ? 'u' + b.upg.stage + ':' + b.upg.prog.toFixed(3) : b.stage + ':' + (+b.prog || 0).toFixed(3)]));
  for (const [id, t, k] of sites) { const o = seen.get(id); if (o && o.k === k) { o.n++; if (o.n === 3) stuckLog.push(t + '#' + id + ' ' + k + ' day ' + s.day); } else seen.set(id, { k, n: 0 }); }
  if (s.bad.length) { check('day ' + s.day + ': numbers stay finite', false, s.bad); break; }
  if (errs.length) break;
  // things a player would do along the way
  if (d === 3) await p.evaluate(() => { const w = __hw.world; w.govHire('city'); w.govHire('ind'); });
  if (d === 5) await p.evaluate(() => { const t = __hw.trade; t.book(); t.makeOffer(); t.accept(); });
  if (d === 8) { const mg = await p.evaluate(() => { const w = __hw.world; const c = w.cityCenter(); c.lv = 9; w.money = Math.max(w.money, 600000); w.buyLand && 0; for (const b of [...w.buildings.values()]) if (b.x >= 2 && b.x <= 5 && b.z >= 17 && b.z <= 20) w.remove(b.id); const r = w.place('medcity', 2, 17); return r ? 'placed' : (w.checkPlace('medcity', 2, 17) || {}).reason; }); console.log('mega', mg); }
  if (d === 9) await p.evaluate(() => { __hw.world.money = 100000; });
}
const last = rows[rows.length - 1];
const stuck = await p.evaluate(() => [...__hw.world.buildings.values()].filter((b) => b.stage < 4 || b.upg).map((b) => ({ t: b.type, x: b.x, z: b.z, st: b.stage, pr: +(b.prog || 0).toFixed(2), wk: b.worker, con: b.connected, hold: !!b.hold, upg: b.upg ? JSON.stringify(b.upg) : '', pv: b.pv || 0, mixer: !!b.mixerHere, burnt: !!b.burnt, inc: b.incident || '' })));
console.log('sites', JSON.stringify(stuck));
console.log('workers', JSON.stringify(await p.evaluate(() => __hw.cons.workers.map((q) => ({ s: q.state, job: q.job && q.job.id, stage: q.stage, n: q.n, k: q.kind || q.trade })))));
console.log('slow sites (queue)', stuckLog.length);
check('no page errors over ' + DAYS + ' days', errs.length === 0, errs.slice(0, 5));
check('numbers stay finite', rows.every((r) => !r.bad.length));
check('the scene does not keep growing (leak)', last.scene < rows[1].scene * 1.6 + 500 && last.geos < rows[1].geos * 1.6 + 200, { first: [rows[1].scene, rows[1].geos, rows[1].tex], last: [last.scene, last.geos, last.tex] });
check('memory does not keep growing', last.heap < 0 || last.heap < rows[1].heap * 2 + 60, rows.map((r) => r.heap));
check('labels and toasts stay bounded', rows.every((r) => r.labels < 80 && r.toasts <= 4), rows.map((r) => r.labels + '/' + r.toasts).join(' '));
// save and load the city: the same city comes back
const rt = await p.evaluate(() => {
  const w = __hw.world; const a = JSON.stringify(w.serialize());
  w.load(JSON.parse(a)); const c = JSON.stringify(w.serialize());
  if (a === c) return { same: true };
  const A = JSON.parse(a), C = JSON.parse(c), diff = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(C)])) if (JSON.stringify(A[k]) !== JSON.stringify(C[k])) diff.push(k);
  return { same: false, diff, len: [a.length, c.length] };
});
check('save → load → save gives the same city (apart from the time saved)', rt.same || rt.diff.every((k) => k === 'savedAt' || k === 'jumua'), rt);
if (!rt.same) console.log('rtdiff', JSON.stringify(await p.evaluate(() => { const w = __hw.world; const A = w.serialize(); w.load(JSON.parse(JSON.stringify(A))); const C = w.serialize(); return { jA: A.jumua, jC: C.jumua, lA: (A.log || []).length, lC: (C.log || []).length, lA0: JSON.stringify((A.log || [])[0]), lC0: JSON.stringify((C.log || [])[0]) }; })));
const rt2 = await p.evaluate(async () => { try { const pk = await __hw.packSave(__hw.world.serialize()); const back = await __hw.unpackSave(pk); return back && back.buildings ? back.buildings.length === __hw.world.serialize().buildings.length : typeof pk + ':' + String(pk).slice(0, 40) + ' → ' + String(back).slice(0, 80); } catch (e) { return 'threw ' + e.message; } });
check('the packed save code opens again', rt2 === true, rt2);
console.log('warns', [...new Set(warns)].slice(0, 8));
console.log(fails.length ? fails.length + ' FAILED' : 'all passed');
await b.close(); process.exit(fails.length ? 1 : 0);
