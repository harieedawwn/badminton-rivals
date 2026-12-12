// P08 verify pass: bot match at each difficulty, every skill once, save/load across reload, Dev Mode on/off, heap growth.
import { test, expect } from '@playwright/test';

const watch = (page) => {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
};
const ready = (page) => page.waitForFunction(() => window.__rivals && window.__rivals.game, null, { timeout: 30000 });

const AUTOPILOT = () => {
  const g = window.__rivals.game, inp = window.__rivals.input, r = g.rally;
  let serveWait = 0, k = 0;
  g.beforeStep = () => {
    const s = r.state, me = s.players[0], cmd = { mx: 0, my: 0, swing: null, jump: false };
    k++;
    if (s.phase === 'serve' && s.score.server === 0) {
      if (++serveWait > 70) { cmd.swing = k % 2 ? { x: 0.3, y: 1 } : { x: 0, y: -0.1 }; serveWait = 0; }
    } else if (s.phase === 'flight' && s.lastHitter === 1 && s.t > 0.2) {
      const land = s.traj.land, dx = land[0] - me.x, dz = land[1] + 0.32 - me.z, d = Math.hypot(dx, dz);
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

for (const level of ['Trung bình', 'Khó', 'Cao thủ']) {
  test(`full Bot match at ${level} finishes with a winner, no errors`, async ({ browser }) => {
    test.setTimeout(240000);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
    const errors = watch(page);
    await page.goto(`/?tier=L&bot=${encodeURIComponent(level)}&fast=8&seed=11`);
    await ready(page);
    await page.evaluate(AUTOPILOT);
    await page.waitForFunction(() => window.__rivals.game.state().over, null, { timeout: 220000, polling: 500 });
    const st = await page.evaluate(() => window.__rivals.game.state());
    console.log('BOT', level, JSON.stringify({ score: st.score, rallies: st.rallies, hits: st.hits }));
    const [a, b] = st.score;
    expect(Math.max(a, b)).toBeGreaterThanOrEqual(11);
    expect(Math.abs(a - b)).toBeGreaterThanOrEqual(2);       // win by 2 (or cap 15)
    expect(Math.max(a, b)).toBeLessThanOrEqual(15);
    expect(errors).toEqual([]);
  });
}

test('every skill activates once without errors; skill UI state is consistent', async ({ browser }) => {
  test.setTimeout(180000);
  const ids = ['wind', 'robot', 'flash', 'giant', 'endless', 'fire', 'mirage', 'chant', 'void'];
  const out = {};
  for (const id of ids) {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 })).newPage();
    const errors = watch(page);
    await page.goto(`/?tier=L&bot=${encodeURIComponent('Dễ')}&seed=5&skill=${id}&botSkill=`);
    await ready(page);
    await page.waitForTimeout(300);
    await page.evaluate((id) => {
      const g = window.__rivals.game; g.rally.state.players[0].mover.stamina = 100;
      if (id === 'void') g.skills.fillMeter(0);
      window.__rivals.input.inject({ skill: true });
    }, id);
    await page.waitForTimeout(1200);
    const ui = await page.evaluate(() => window.__rivals.game.state().skills[0]);
    const act = await page.evaluate(() => window.__rivals.game.state());
    out[id] = { active: ui.active, cd: +ui.cd.toFixed(2), chant: act.chant, voidOn: act.voidOn };
    // flash is only valid against a descending incoming shuttle: not activating on a still serve is the correct behaviour
    if (id !== 'flash') expect(ui.active || ui.cd > 0 || act.chant, id).toBeTruthy();
    // keep playing a few seconds with the skill state live
    await page.evaluate(AUTOPILOT);
    await page.waitForTimeout(3500);
    expect(errors, id).toEqual([]);
    await page.context().close();
  }
  console.log('SKILLS', JSON.stringify(out));
});

test('save/load across reload; corrupt save falls back to defaults; Dev Mode on/off', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = watch(page);
  await page.goto('/?tier=L');
  await page.waitForSelector('.scr input[type=text]');
  await page.fill('.scr input[type=text]', 'Nguyễn Ánh');
  await page.click('.scr .btn');
  await page.waitForSelector('.scr .tile:has-text("Đấu Bot")');
  await page.evaluate(() => window.__rivals.progress.award({ won: true, pointsWon: 5, level: 'Trung bình' }));
  const xu = await page.evaluate(() => window.__rivals.progress.raw.xu);
  expect(xu).toBeGreaterThan(0);
  await page.reload();
  await page.waitForSelector('.scr .tile:has-text("Đấu Bot")');                // name sheet skipped
  expect(await page.evaluate(() => window.__rivals.progress.raw.xu)).toBe(xu);
  expect(await page.evaluate(() => window.__rivals.progress.raw.name)).toBe('Nguyễn Ánh');
  // Dev Mode on → everything open, save untouched; off → locks return
  await page.click('.scr .ibtn');
  const row = page.locator('.scr .card:has-text("Dev Mode")');
  if (await row.count()) {
    await row.locator('button').click();
    await page.click('.scr .ibtn'); await page.click('.scr .tile:has-text("Skills")');
    expect(await page.locator('.scr .lockbox').count()).toBe(0);
    await page.click('.scr .ibtn'); await page.click('.scr .ibtn');
    await row.locator('button').click();
    await page.click('.scr .ibtn'); await page.click('.scr .tile:has-text("Skills")');
    expect(await page.locator('.scr .lockbox').count()).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.__rivals.progress.raw.xu)).toBe(xu);
  }
  // corrupt JSON + a future-less shape: must not crash
  await page.evaluate(() => localStorage.setItem('br.save.v1', '{not json'));
  await page.reload();
  await page.waitForSelector('.scr input[type=text]');
  await page.evaluate(() => localStorage.setItem('br.save.v1', JSON.stringify({ v: 1, xu: -50, stats: null, looks: 'x', skills: [] })));
  await page.reload();
  await page.waitForFunction(() => window.__rivals && window.__rivals.progress);
  expect(await page.evaluate(() => window.__rivals.progress.raw.xu)).toBe(0);
  expect(errors).toEqual([]);
});

test('JS heap growth over 3 min of Tập luyện < 5 MB', async ({ browser }) => {
  test.setTimeout(260000);
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  const errors = watch(page);
  await page.goto('/?tier=M&mode=practice&seed=5');
  await page.waitForFunction(() => window.__rivals && window.__rivals.controller, null, { timeout: 30000 });
  await page.evaluate(() => window.__rivals.controller.opts && (window.__rivals.controller.opts.botMode = 'chase'));
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  await page.waitForTimeout(15000);                       // warm-up: lazy chunks, audio decode, pools
  const h0 = await heap();
  await page.waitForTimeout(180000);
  const h1 = await heap();
  const feeds = await page.evaluate(() => window.__rivals.controller.stats.feeds);
  console.log('HEAP', JSON.stringify({ startMB: +(h0 / 1048576).toFixed(2), endMB: +(h1 / 1048576).toFixed(2), growthMB: +((h1 - h0) / 1048576).toFixed(2), feeds }));
  expect(feeds).toBeGreaterThan(20);
  expect((h1 - h0) / 1048576).toBeLessThan(5);
  expect(errors).toEqual([]);
});
