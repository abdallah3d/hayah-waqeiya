// 6.3 checks: the defence mode — off until turned on for the city; walls and traps stand at once without a road;
// raiders ride in from the desert edge, break walls, wreck and loot; towers, a catapult, knights and traps fight
// back; the wave ends with bounty and gems; the schedule warns before; the save keeps it all.
import { open, newCity, checker } from './lib.mjs';
const out = process.argv[2] || '/tmp';
const { b, p, errs } = await open();
const { fails, check } = checker();
await newCity(p);
await p.addStyleTag({ content: '#toasts,#goals{pointer-events:none}' });
await p.evaluate(() => {
  const w = __hw.world; __hw.ui.h.setSpeed(0); __hw.setTool('view'); w.money = 900000; w.gems = 500;
  const rd = []; for (let z = 2; z <= 23; z++) rd.push({ x: 11, z }); for (let x = 2; x <= 21; x++) { rd.push({ x, z: 8 }); rd.push({ x, z: 14 }); }
  w.addRoads(rd); w.roadsChanged();
  w.place('center', 12, 9, { free: true, stage: 4, lv: 5 });
  for (let x = 2; x <= 20; x += 1) { if (x === 11 || (x >= 12 && x <= 14)) continue; w.place(x % 3 ? 'house' : 'shops', x, 9, { free: true, stage: 4 }); w.place(x % 4 ? 'house' : 'apart', x, 13, { free: true, stage: 4 }); }
  w.place('storage', 15, 15, { free: true, stage: 4 });
  __hw.econ.recompute();
});
let r = await p.evaluate(() => ({ on: __hw.def.st.on, tab: getComputedStyle(document.querySelector('.pick-tabs [data-cat="def"]') || document.body).display, bar: __hw.def.bar() }));
check('off by default: no raids, no defence tab', !r.on && r.tab === 'none' && r.bar === null, r);
// turn it on from the settings
await p.evaluate(() => { __hw.ui.open('settings'); }); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#settings [data-def="on"]').click()); await p.waitForTimeout(300);
r = await p.evaluate(() => ({ on: __hw.def.st.on, next: __hw.def.st.next, day: __hw.world.day, btn: document.querySelector('#settings [data-def="on"]').classList.contains('on'), tab: getComputedStyle(document.querySelector('.pick-tabs [data-cat="def"]')).display }));
check('on from the settings: the first raid in two days, and the defence tab appears', r.on && r.btn && r.next === r.day + 2 && r.tab !== 'none', r);
await p.evaluate(() => __hw.ui.close('settings'));
// walls and traps: no road needed, up at once
r = await p.evaluate(() => {
  const w = __hw.world, o = {};
  const m0 = w.money; const wall = w.place('dwall', 6, 4); o.wall = wall && { st: wall.stage, con: wall.connected }; o.paid = m0 - w.money;
  for (let x = 2; x <= 20; x++) if (x !== 11) w.place('dwall', x, 5);
  const t = w.place('dtrap', 11, 4) || null; o.trapOnRoad = !!t;
  o.trap = !!w.place('dtrap', 10, 6);
  o.tower = w.place('dtower', 10, 7); o.towerSt = o.tower && o.tower.stage; o.tower = !!o.tower;
  const t2 = w.place('dtower', 12, 7, { free: true, stage: 4 }); o.t2 = !!t2;
  o.noRoadTower = (w.checkPlace('dtower', 4, 2) || {}).reason;
  o.cat = !!w.place('dcatapult', 15, 6, { free: true, stage: 4 }) || (w.checkPlace('dcatapult', 15, 6) || {}).reason;
  o.bar = !!w.place('dbarracks', 7, 6, { free: true, stage: 4 }) || (w.checkPlace('dbarracks', 7, 6) || {}).reason;
  return o;
});
check('a wall goes up at once, anywhere on your land, without a road', r.wall && r.wall.st === 4 && r.wall.con && r.paid === 160 && r.trap, r);
check('a tower needs a road like any building and is built by the crew', r.tower && r.towerSt === 0 && /طريق/.test(r.noRoadTower || ''), r);
check('the catapult and the barracks go in', r.cat === true && r.bar === true, r);
// a test wave
const w0 = await p.evaluate(() => ({ money: __hw.world.money, gems: __hw.world.gems, power: __hw.def.power(), plan: __hw.def.plan() }));
r = await p.evaluate(() => { const ok = __hw.def.start(true); return { ok, total: __hw.def.active && __hw.def.active.total, knights: __hw.def.knights.length, bar: __hw.def.bar() }; });
check('a test wave sets out, and the knights muster', r.ok && r.total >= 4 && r.knights >= 2 && r.bar && r.bar.fight, r);
await p.evaluate(() => { __hw.ui.h.raidLook(); });
let mid = null;
for (let i = 0; i < 200; i++) {
  await p.evaluate(() => { for (let k = 0; k < 20; k++) __hw.fast(0.05); });
  await p.waitForTimeout(40);
  const s = await p.evaluate(() => ({ t: __hw.def.active ? __hw.def.active.t : -1, units: __hw.def.alive().length, shots: __hw.def.shots.length, killed: __hw.def.active ? __hw.def.active.killed : -1 }));
  if (!mid && s.units > 0 && s.t > 12) { await p.evaluate(() => __hw.ui.h.raidLook()); await p.waitForTimeout(900); await p.screenshot({ path: out + '/v63-a-fight.png' }); mid = s; }
  if (s.t < 0) break;
  if (s.t > 80 && !globalThis.dumped) { globalThis.dumped = 1; console.log('late', JSON.stringify(await p.evaluate(() => __hw.def.alive().map((u) => ({ k: u.k, st: u.state, x: +u.x.toFixed(1), z: +u.z.toFixed(1), tg: u.target, hp: Math.round(u.hp), tile: __hw.def.tileOf(u.x, u.z), d: (() => { const t = __hw.def.tileOf(u.x, u.z); return Math.round(__hw.def.dist[t.tz * 72 + t.tx]); })() }))))); }
}
r = await p.evaluate(() => ({ active: !!__hw.def.active, last: __hw.def.st.last, money: __hw.world.money, gems: __hw.world.gems, wave: __hw.def.st.wave, burnt: [...__hw.world.buildings.values()].filter((b) => b.burnt).map((b) => b.type) }));
check('the test wave plays out and ends with a report', !r.active && r.last && r.last.test && r.last.killed > 0, r);
check('a test wave does not count as a wave', r.wave === 0, r);
// a real wave against an empty city: they wreck and loot
await p.evaluate(() => { const w = __hw.world; for (const b of [...w.buildings.values()]) if (__hw.BT[b.type].def) w.remove(b.id); for (const b of w.buildings.values()) b.burnt = 0; __hw.def.dirty = true; w.money = 50000; });
r = await p.evaluate(async () => {
  const d = __hw.def, w = __hw.world, o = {}; d.st.next = w.day; d.st.alerted = true; d.st.dir = 'n';
  o.ok = d.start(); const m0 = w.money; const g0 = w.gems;
  for (let i = 0; i < 2400 && d.active; i++) { __hw.fast(0.05); if (i % 80 === 0) await new Promise((f) => setTimeout(f, 0)); }
  o.last = d.st.last; o.wave = d.st.wave; o.lost = d.st.lost; o.next = d.st.next - w.day; o.burnt = [...w.buildings.values()].filter((b) => b.burnt).length; o.dm = w.money - m0;
  return o;
});
check('undefended, the raiders wreck buildings and ride off with loot; the next wave is set three days on', r.ok && r.last && !r.last.won && r.last.lost > 0 && r.wave === 1 && r.lost === 1 && r.next === 3, r);
// the schedule: a warning in the morning, the raid at five
r = await p.evaluate(() => {
  const d = __hw.def, w = __hw.world, o = {}; d.st.next = w.day; d.st.alerted = false; w.hour = 10.5;
  d.hourly(false); o.a1 = d.st.alerted; w.hour = 11.2; d.hourly(false); o.a2 = d.st.alerted; o.bar = d.bar(); w.hour = 17.1; d.hourly(false); o.started = !!d.active; d.stop(true);
  return o;
});
check('the scouts warn at eleven and the raid comes at five', !r.a1 && r.a2 && r.bar && /الساعة ٥/.test(r.bar.text) && r.started, r);
// the civic panel shows the defence and its test button
await p.evaluate(() => __hw.ui.h.openCivic()); await p.waitForTimeout(400);
r = await p.evaluate(() => { const e = document.querySelector('#civicBody .df'); return e ? e.innerText.replace(/\s+/g, ' ') : null; });
await p.screenshot({ path: out + '/v63-b-civic.png' });
check('«شؤون البلدية» shows the next wave, the two strengths and the test button', r && /الموجة الجاية/.test(r) && /قوة دفاعك/.test(r) && /جرّب دفاعك/.test(r), r);
await p.evaluate(() => __hw.ui.close('civic'));
// save and load
r = await p.evaluate(() => { const w = __hw.world; w.place('dtrap', 9, 6, { free: true, stage: 4 }).sp = 1; const d = w.serialize(); w.load(JSON.parse(JSON.stringify(d))); const t = [...w.buildings.values()].find((b) => b.type === 'dtrap'); return { def: w.def, sp: t && t.sp, walls: [...w.buildings.values()].filter((b) => b.type === 'dwall').length }; });
check('the save keeps the defence and a spent trap', r.def && r.def.on && r.def.wave === 1 && r.sp === 1, r);
// 6.3 fix: the workers' caravan opens with extra hands hired (it broke since 5.1)
r = await p.evaluate(() => { const w = __hw.world; w.money = 1e6; w.hireCrew(0); w.hireCrew(1); try { const h = __hw.ui.campInfo(__hw.cons.workers.map((q) => ({ status: 'x' })), w); return { ok: true, n: (h.match(/class="crew"/g) || []).length, extra: /ومعه/.test(h) }; } catch (e) { return { ok: false, e: e.message }; } });
check('the workers caravan opens with extra hands hired', r.ok && r.n === 4 && r.extra, r);
console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'ok   no errors');
console.log(fails.length ? fails.length + ' FAILED' : 'all passed');
await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
