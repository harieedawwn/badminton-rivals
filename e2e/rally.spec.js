import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOTS = process.env.SHOTS_DIR || 'test-results/shots';

// Scripted human (stick intents injected through the input test hook) vs the `Dễ` bot.
const AUTOPILOT = () => {
  const g = window.__rivals.game, inp = window.__rivals.input, r = g.rally;
  let serveWait = 0, k = 0;
  g.beforeStep = () => {
    const s = r.state, me = s.players[0];
    const cmd = { mx: 0, my: 0, swing: null, jump: false };
    k++;
    if (s.phase === 'serve' && s.score.server === 0) {
      if (++serveWait > 70) { cmd.swing = k % 2 ? { x: 0.3, y: 1 } : { x: 0, y: -0.1 }; serveWait = 0; }
    } else if (s.phase === 'flight' && s.lastHitter === 1 && s.t > 0.2) {
      const land = s.traj.land;
      const tx = land[0], tz = land[1] + 0.32;            // feet just behind the landing point
      const dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz);
      if (d > 0.08) { const m = d > 1.4 ? 1 : Math.max(0.3, Math.min(0.8, d / 0.45)); cmd.mx = dx / d * m; cmd.my = -dz / d * m; }
      const hc = r.hitCenter(0, [0, 0, 0]), p = r.sampleAhead(0.05, [0, 0, 0]);
      if (me.swingT <= 0 && me.lockT <= 0 && Math.hypot(p[0] - hc[0], p[1] - hc[1], p[2] - hc[2]) < 0.5)
        cmd.swing = k % 3 === 0 ? { x: 0.1, y: 0.1 } : { x: ((k * 7) % 11) / 11 - 0.5, y: 0.9 };
    } else if (s.phase === 'flight') {
      const dx = 0 - me.x, dz = 3.6 - me.z, d = Math.hypot(dx, dz);
      if (d > 0.2) { cmd.mx = dx / d * 0.7; cmd.my = -dz / d * 0.7; }
    }
    inp.inject(cmd);
  };
};

test('scripted rally vs Dễ bot reaches 11 points without errors', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?tier=L&bot=D%E1%BB%85&fast=6&seed=5');
  await page.waitForFunction(() => window.__rivals && window.__rivals.game, null, { timeout: 30000 });
  await page.evaluate(AUTOPILOT);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForFunction(() => window.__rivals.game.state().hits > 6, null, { timeout: 60000 });
  await page.screenshot({ path: `${SHOTS}/rally-mid.png` });
  await page.waitForFunction(() => Math.max(...window.__rivals.game.state().score) >= 11, null, { timeout: 200000, polling: 500 });
  const st = await page.evaluate(() => window.__rivals.game.state());
  console.log('RALLY', JSON.stringify({ score: st.score, rallies: st.rallies, hits: st.hits }));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/rally-end.png` });
  expect(st.hits / st.rallies).toBeGreaterThan(1.5);
  expect(errors).toEqual([]);
});

for (const tier of ['L', 'M', 'H'])
test(`frame time at 6× CPU throttle, 390×844, during a rally, tier ${tier}`, async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`/?tier=${tier}&bot=Kh%C3%B3&seed=3`);
  await page.waitForFunction(() => window.__rivals && window.__rivals.game, null, { timeout: 30000 });
  await page.evaluate(AUTOPILOT);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  // JS work per frame (game logic + render submit), measured around the real loop
  const res = await page.evaluate(() => new Promise((done) => {
    const ups = window.__rivals.updaters, work = [], raf = [];
    const orig = ups.slice();
    ups.length = 0;
    const R = window.__rivals.stage.renderer, render = R.render.bind(R);
    let acc = 0;
    ups.push((dt) => { const t0 = performance.now(); for (const u of orig) u(dt); acc += performance.now() - t0; });
    R.render = (s, c) => { const t0 = performance.now(); render(s, c); work.push(acc + performance.now() - t0); acc = 0; };
    let last = 0;
    const tick = (t) => { if (last) raf.push(t - last); last = t; if (raf.length < 240) requestAnimationFrame(tick); else finish(); };
    requestAnimationFrame(tick);
    function finish() {
      const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
      done({ rafMed: med(raf), workMed: med(work), workMax: Math.max(...work), n: work.length, calls: window.__rivals.calls(), tris: window.__rivals.tris() });
    }
  }));
  console.log('PERF6x', tier, JSON.stringify(res));
  expect(res.calls).toBeLessThanOrEqual(40);
  expect(res.workMed).toBeLessThanOrEqual(tier === 'L' ? 33 : 16.7);   // L = 30 fps tier (perf.md)
});
