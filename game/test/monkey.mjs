// Random taps on everything a player can tap, in a small busy city, to shake out errors in the menus and panels.
import { open, newCity, checker } from './lib.mjs';
const [W, H, N, SEED] = [+(process.argv[2] || 393), +(process.argv[3] || 727), +(process.argv[4] || 300), +(process.argv[5] || 7)];
const { b, p, errs } = await open({ w: W, h: H });
const { fails, check } = checker();
await newCity(p);
await p.evaluate(() => {
  const w = __hw.world; w.money = 400000; w.gems = 2000;
  const rd = []; for (let z = 1; z <= 22; z++) rd.push({ x: 6, z }, { x: 14, z }); for (let x = 1; x <= 22; x++) rd.push({ x, z: 6 }, { x, z: 14 });
  w.addRoads(rd); w.roadsChanged();
  w.place('center', 8, 2, { free: true, stage: 4, lv: 4 });
  const T = ['house', 'apart', 'shops', 'mosque', 'park', 'school', 'police', 'clinic', 'workshop', 'palmfarm', 'storage', 'grocery', 'hospital', 'factory', 'market'];
  let i = 0; for (const [x0, z0] of [[1, 7], [7, 7], [15, 7], [1, 15], [7, 15], [15, 15]]) for (let x = x0; x < x0 + 5; x += 2) for (let z = z0; z < z0 + 6; z += 3) w.place(T[i++ % T.length], x, z, { free: true, stage: i % 4 ? 4 : 1 });
  __hw.econ.recompute(); __hw.fast(30);
});
let seed = SEED; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const BAD = /جديدة|امسح|احذف|حذف|مدينة ثانية|ابدأ من|استورد|صدّر|انسخ الرمز|شارك|تقييم|خروج|اطلع/;
const trail = [];
for (let i = 0; i < N; i++) {
  const n0 = errs.length;
  const pick = await p.evaluate(({ r, BADs }) => {
    const BAD = new RegExp(BADs);
    const els = [...document.querySelectorAll('button, [role=button], .card, [data-go], [data-act], [data-civ], [data-sell], [data-con], [data-crew], summary, input[type=range], select')]
      .filter((e) => { if (e.disabled) return false; const q = e.getBoundingClientRect(); if (q.width < 4 || q.height < 4 || q.bottom < 0 || q.top > innerHeight || q.right < 0 || q.left > innerWidth) return false; const st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity < 0.05) return false; const t = (e.textContent || '') + ' ' + (e.getAttribute('aria-label') || ''); if (BAD.test(t)) return false; if (e.closest('#menu') && __hw.mode !== 'menu') return false; const at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return at && (at === e || e.contains(at)); });
    if (!els.length || r < 0.18) return { canvas: true };
    const e = els[Math.floor(r * 7919) % els.length]; const q = e.getBoundingClientRect();
    return { x: q.left + q.width / 2, y: q.top + q.height / 2, what: (e.id ? '#' + e.id + ' ' : '') + (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40) };
  }, { r: rnd(), BADs: BAD.source });
  if (pick.canvas) { pick.x = 30 + rnd() * (W - 60); pick.y = 120 + rnd() * (H - 260); pick.what = 'map'; }
  trail.push(pick.what);
  try { await p.touchscreen.tap(pick.x, pick.y); } catch (e) { }
  await p.waitForTimeout(rnd() < 0.2 ? 400 : 90);
  if (rnd() < 0.05) await p.evaluate(() => __hw.fast(8));
  const st = await p.evaluate(() => __hw.mode);
  if (st !== 'play' && st !== 'menu') { /* street etc */ }
  if (st === 'menu') { await p.evaluate(() => { const c = document.querySelector('#btnContinue, #btnResume, [data-act="continue"]'); c && c.click(); }); await p.waitForTimeout(400); }
  if (errs.length > n0) { console.log('error after', i, JSON.stringify(trail.slice(-6)), errs.slice(n0)); }
}
await p.screenshot({ path: `/tmp/monkey-${W}x${H}.png` });
check(`${N} random taps at ${W}×${H} without errors`, errs.length === 0, [...new Set(errs)].slice(0, 6));
console.log(fails.length ? fails.length + ' FAILED' : 'all passed');
await b.close(); process.exit(fails.length ? 1 : 0);
