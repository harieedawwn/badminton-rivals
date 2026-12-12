import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOTS = process.env.SHOTS_DIR || 'test-results/shots';

async function open(browser, q, size = { width: 360, height: 740 }) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`/?tier=M&bot=D%E1%BB%85&seed=5&${q}`);
  await page.waitForFunction(() => window.__rivals && window.__rivals.game, null, { timeout: 30000 });
  return { page, errors };
}

test('skill VFX: freeze pane, Void square court, fire shot; button state; no errors', async ({ browser }) => {
  test.setTimeout(120000);
  fs.mkdirSync(SHOTS, { recursive: true });

  // Đầu xạ Chú pháp: no stick push → the near player is frozen in the glass pane
  {
    const { page, errors } = await open(browser, 'skill=chant&botSkill=');
    await page.waitForTimeout(400);
    await page.evaluate(() => { const r = window.__rivals; r.game.rally.state.players[0].mover.stamina = 100; r.input.inject({ skill: true }); });
    await page.waitForFunction(() => window.__rivals.game.state().chant, null, { timeout: 5000 });
    await page.screenshot({ path: `${SHOTS}/skill-chant-chevrons.png` });
    await page.waitForFunction(() => window.__rivals.game.state().frozen[0], null, { timeout: 5000 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SHOTS}/skill-freeze.png` });
    const calls = await page.evaluate(() => window.__rivals.calls());
    console.log('FREEZE calls', calls);
    expect(calls).toBeLessThanOrEqual(40);
    await page.waitForFunction(() => !window.__rivals.game.state().frozen[0], null, { timeout: 8000 });
    expect(errors).toEqual([]);
    await page.context().close();
  }
  // Void Badminton: meter full → hard cut to the black void, 6.1 × 6.1 court
  {
    const { page, errors } = await open(browser, 'skill=void&botSkill=');
    const ui0 = await page.evaluate(() => window.__rivals.game.state().skills[0]);
    expect(ui0.meter).toBe(0);
    await page.evaluate(() => { const g = window.__rivals.game; g.skills.fillMeter(0); window.__rivals.input.inject({ skill: true }); });
    await page.waitForFunction(() => window.__rivals.game.state().voidOn, null, { timeout: 5000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SHOTS}/skill-void.png` });
    const calls = await page.evaluate(() => window.__rivals.calls());
    console.log('VOID calls', calls);
    expect(calls).toBeLessThanOrEqual(40);
    expect(errors).toEqual([]);
    await page.context().close();
  }
  // Cầu lửa: racket tell, then the fire shot in flight (serve held until the tell is over)
  {
    const { page, errors } = await open(browser, 'skill=fire&botSkill=');
    await page.evaluate(() => {
      const g = window.__rivals.game, inp = window.__rivals.input;
      g.rally.state.players[0].mover.stamina = 100;
      inp.inject({ skill: true });
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SHOTS}/skill-fire-tell.png` });
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const g = window.__rivals.game, inp = window.__rivals.input;
      let k = 0;
      // serve high, then return the bot's shot (a serve never carries the fire)
      g.beforeStep = () => {
        const s = g.rally.state, me = s.players[0], cmd = { mx: 0, my: 0, swing: null };
        k++;
        if (s.phase === 'serve' && s.score.server === 0 && k % 80 === 0) cmd.swing = { x: 0, y: 1 };
        else if (s.phase === 'flight' && s.lastHitter === 1 && s.t > 0.15) {
          const dx = s.traj.land[0] - me.x, dz = s.traj.land[1] + 0.32 - me.z, d = Math.hypot(dx, dz);
          if (d > 0.08) { const m = d > 1.4 ? 1 : Math.max(0.3, Math.min(0.8, d / 0.45)); cmd.mx = dx / d * m; cmd.my = -dz / d * m; }
          const hc = g.rally.hitCenter(0, [0, 0, 0]), p = g.rally.sampleAhead(0.05, [0, 0, 0]);
          if (me.swingT <= 0 && me.lockT <= 0 && Math.hypot(p[0] - hc[0], p[1] - hc[1], p[2] - hc[2]) < 0.5) cmd.swing = { x: 0.3, y: -0.6 };
        }
        inp.inject(cmd);
      };
    });
    await page.waitForFunction(() => { const s = window.__rivals.game.rally.state; return s.phase === 'flight' && s.shot.flags.fire && s.t > 0.2; }, null, { timeout: 40000, polling: 'raf' });
    await page.screenshot({ path: `${SHOTS}/skill-fire-shot.png` });
    const st = await page.evaluate(() => ({ ring: window.__rivals.game.rally.state.ring.visible, calls: window.__rivals.calls() }));
    console.log('FIRE', JSON.stringify(st));
    expect(st.ring).toBe(false);                    // hidden preview
    expect(st.calls).toBeLessThanOrEqual(40);
    expect(errors).toEqual([]);
    await page.context().close();
  }
});

test('Không sử dụng skill: no skill button, no skills instantiated', async ({ browser }) => {
  const { page, errors } = await open(browser, 'noskill=1');
  const st = await page.evaluate(() => ({ skills: window.__rivals.game.skills, btn: getComputedStyle(document.querySelector('.ctl .skill')).display }));
  expect(st.skills).toBeNull();
  expect(st.btn).toBe('none');
  expect(errors).toEqual([]);
  await page.context().close();
});
