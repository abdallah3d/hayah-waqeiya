import { chromium } from 'playwright';
export async function open({ w = 393, h = 727, file = new URL('../dist/index.html', import.meta.url).pathname } = {}) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [], warns = [];
  p.on('pageerror', (e) => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); else if (m.type() === 'warning' && !/WebGL|GPU stall|swiftshader/i.test(m.text())) warns.push(m.text()); });
  await p.goto('file://' + file);
  await p.waitForFunction(() => window.__hw && window.__hw.mode === 'menu', null, { timeout: 40000 });
  return { b, ctx, p, errs, warns };
}
export async function newCity(p, name = 'ابوسند') {
  await p.fill('#mayorInput', name);
  await p.tap('#btnNew');
  await p.waitForFunction(() => __hw.mode === 'play', null, { timeout: 30000 });
}
export function checker() {
  const fails = [];
  const check = (name, ok, extra = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (extra !== '' ? '  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) : '')); if (!ok) fails.push(name); };
  return { fails, check };
}
