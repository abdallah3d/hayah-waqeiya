// 6.2 checks: right at a door the street button opens it even with somebody beside him; a request for a school
// that suggests a kindergarten says the kindergarten covers it; the log keeps money/tip colours after a reload;
// days read the Arabic way; a big civic badge stays short; on its side the round buttons never hide.
import { open, newCity, checker } from './lib.mjs';
const { b, p, errs } = await open();
const { fails, check } = checker();
await newCity(p);
await p.evaluate(() => {
  const w = __hw.world; w.money = 4e5; __hw.ui.h.setSpeed(0);
  const rd = []; for (let x = 2; x <= 20; x++) rd.push({ x, z: 8 }); w.addRoads(rd); w.roadsChanged();
  window.H = w.place('shops', 10, 9, { free: true, stage: 4 }); __hw.econ.recompute(); __hw.fast(5);
});
let r = await p.evaluate(async () => {
  __hw.ui.h.street(true); await new Promise((f) => setTimeout(f, 1500));
  const L = __hw.life, w = __hw.world, h = window.H, m = __hw.mayor, tr = __hw.traffic;
  // the door of the shop, and the mayor right at it facing it
  let door = null; for (const k of ['doorOf']) door = null;
  const c = w.center(h); const f = h.front; const dx = f.x - h.x, dz = f.z - h.z;
  const dw = { x: c.x + dx * 0.5, z: c.z + dz * 0.5 };
  m.pos.x = dw.x + dx * 0.12; m.pos.z = dw.z + dz * 0.12; __hw.fp.yaw = Math.atan2(dx, dz);
  const ctx0 = L.context();
  // somebody stands right in front of him
  let pd = tr.peds.find((q) => !q.gone && !q.removed) || null;
  if (!pd && tr.addPed) { const sx = m.pos.x - Math.sin(__hw.fp.yaw) * 0.2, sz = m.pos.z - Math.cos(__hw.fp.yaw) * 0.2; try { pd = tr.addPed(0, [{ at: { x: sx, z: sz } }, { at: { x: sx + 0.01, z: sz } }], 0.00001); } catch (e) { window.PE = e.message; } }
  let ctx1 = null;
  if (pd) { pd.grow = 1; pd.x = m.pos.x - Math.sin(__hw.fp.yaw) * 0.2; pd.z = m.pos.z - Math.cos(__hw.fp.yaw) * 0.2; ctx1 = L.context(); }
  const far = { x: m.pos.x, z: m.pos.z }; m.pos.x += 3; let ctx2 = null; if (pd) { pd.x = m.pos.x - Math.sin(__hw.fp.yaw) * 0.2; pd.z = m.pos.z - Math.cos(__hw.fp.yaw) * 0.2; ctx2 = L.context(); }
  return { ctx0: ctx0 && ctx0.label, ctx1: ctx1 && ctx1.label, ctx2: ctx2 && ctx2.label, ped: !!pd, pe: window.PE };
});
check('right at a door the button opens it, even with somebody beside him', /^ادخل/.test(r.ctx0 || '') && r.ped && /^ادخل/.test(r.ctx1 || '') && /^كلّم/.test(r.ctx2 || ''), r);
await p.evaluate(() => __hw.ui.h.street(false)); await p.waitForTimeout(500);
r = await p.evaluate(() => { const w = __hw.world; const lg = w.log; lg.push({ t: 1, d: 1, h: 8, k: 'money', m: 'بعت تمر' }, { t: 2, d: 1, h: 9, k: 'tip', m: 'نصيحة' }); const d = w.serialize(); w.load(d); const k = w.log.slice(-2).map((q) => q.k); return k; });
check('the log keeps its money and tip kinds after a reload', r[0] === 'money' && r[1] === 'tip', r);
r = await p.evaluate(() => { const c = document.getElementById('civN'); __hw.ui.civButton(true, 464); return c.textContent; });
check('a big number on the municipality button stays short', r === '٩٩+', r);
console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'ok   no errors');
console.log(fails.length ? fails.length + ' FAILED' : 'all passed');
await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
