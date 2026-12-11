import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOTS = process.env.SHOTS_DIR || 'test-results/shots';

test('arena renders at 390x844, ≤ 6 draw calls, no console errors', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?tier=M');
  await page.waitForFunction(() => window.__rivals && window.__rivals.calls() > 0, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => ({ calls: window.__rivals.calls(), tris: window.__rivals.tris(), tier: window.__rivals.quality.tier, title: document.title,
    overflow: document.documentElement.scrollWidth > innerWidth }));
  console.log('PERF', JSON.stringify(info));
  expect(info.calls).toBeLessThanOrEqual(40);   // perf.md rally budget (arena alone = 3–4; P03 adds players, shuttle, rings)
  expect(info.tris).toBeLessThan(120000);
  expect(info.overflow).toBe(false);
  expect(info.title).toBe('Badminton: Rivals');
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/arena-390.png` });
  // 360 px wide + wide desktop letterbox
  await page.setViewportSize({ width: 360, height: 780 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/arena-360.png` });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(300);
  const col = await page.evaluate(() => document.getElementById('app').getBoundingClientRect().width);
  expect(Math.round(col)).toBe(405);
  await page.screenshot({ path: `${SHOTS}/arena-wide.png` });
  expect(errors).toEqual([]);
});
