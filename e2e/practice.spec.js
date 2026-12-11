import { test, expect } from '@playwright/test';

test('Tập luyện: 20 feeds in a row, panel works at 360px, sounds load, no errors', async ({ browser }) => {
  test.setTimeout(150000);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?tier=L&mode=practice&fast=8&seed=5');
  await page.waitForFunction(() => window.__rivals && window.__rivals.controller, null, { timeout: 30000 });

  // panel: collapsed by default, opens, no horizontal overflow, buttons switch the bot mode
  const pp = page.locator('.pp');
  await expect(pp).toBeVisible();
  await pp.locator('.bar').click();
  await expect(pp).toHaveClass(/open/);
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(over).toBe(false);
  await pp.locator('[data-mode="chase"]').click();
  await pp.locator('[data-sw="instantStamina"]').click();
  expect(await page.evaluate(() => [window.__rivals.controller.opts.botMode, window.__rivals.controller.opts.instantStamina])).toEqual(['chase', true]);
  await pp.locator('[data-mode="lob"]').click();
  await pp.locator('.bar').click();

  // first pointerdown unlocked audio and loaded the files
  await page.waitForFunction(() => window.__rivals.sfx.ready, null, { timeout: 20000 });

  // 20 feeds, human idle: no stuck state, score never shown/over
  await page.waitForFunction(() => window.__rivals.controller.stats.feeds >= 20, null, { timeout: 120000, polling: 500 });
  const st = await page.evaluate(() => ({ over: window.__rivals.game.rally.state.score.over, phase: window.__rivals.game.rally.state.phase }));
  expect(st.over).toBe(false);
  expect(await page.locator('.hud .score').isHidden()).toBe(true);
  expect(errors).toEqual([]);
});
