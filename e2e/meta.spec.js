import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOTS = process.env.SHOTS_DIR || 'test-results/shots';
const NAME = 'Nguyễn Thị Ánh Tuyết Đặng';   // long, full diacritics (trimmed to 16 by the field)

for (const [w, h] of [[360, 740], [430, 932]]) {
  test(`meta screens ${w}x${h}: no overflow, targets ≥ 44px, no console errors`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/?tier=L');
    await page.waitForSelector('.scr input[type=text]');
    await page.fill('.scr input[type=text]', NAME);
    const stored = await page.evaluate(() => document.querySelector('.scr input[type=text]').value);
    expect(stored.length).toBeLessThanOrEqual(16);
    await page.click('.scr .btn');
    fs.mkdirSync(SHOTS, { recursive: true });
    const check = async (tag) => {
      const r = await page.evaluate(() => {
        const bad = [...document.querySelectorAll('.scr button, .scr input')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map((b) => b.textContent || b.className);
        const sc = document.querySelector('.scr'); const over = [...sc.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'visible').length;
        return { small: bad, hscroll: sc.scrollWidth > sc.clientWidth, over, page: document.documentElement.scrollWidth > innerWidth };
      });
      expect(r.small, tag).toEqual([]); expect(r.hscroll, tag).toBe(false); expect(r.page, tag).toBe(false);
      await page.screenshot({ path: `${SHOTS}/meta-${tag}-${w}.png` });
    };
    await page.waitForSelector('.scr .tile');
    await check('menu');
    for (const [label, tag] of [['Nâng cấp', 'upgrade'], ['Skills', 'skills'], ['Tủ đồ', 'locker']]) {
      await page.click(`.scr .tile:has-text("${label}")`);
      await page.waitForTimeout(tag === 'locker' ? 600 : 100);
      await check(tag);
      await page.click('.scr .ibtn');
    }
    await page.click('.scr .tile:has-text("Đấu Bot")'); await check('bot');
    await page.click('.scr .ibtn'); await page.click('.scr .ibtn');
    await check('settings');
    expect(errors).toEqual([]);
  });
}

test('Dev Mode (if the plugin exists) unlocks everything without touching the save', async ({ page }) => {
  await page.goto('/?tier=L');
  await page.waitForSelector('.scr input[type=text]');
  await page.fill('.scr input[type=text]', 'Ánh');
  await page.click('.scr .btn');
  await page.click('.scr .ibtn');                       // gear
  const row = page.locator('.scr .card:has-text("Dev Mode")');
  if (await row.count() === 0) return;                  // plugin deleted: core still works
  await row.locator('button').click();
  await page.click('.scr .ibtn'); await page.click('.scr .tile:has-text("Skills")');
  expect(await page.locator('.scr .lockbox').count()).toBe(0);
  expect(await page.evaluate(() => window.__rivals.progress.raw.xu)).toBe(0);
});

test('?bot= quick URL still starts a match directly', async ({ page }) => {
  await page.goto('/?tier=L&bot=D%E1%BB%85&seed=5');
  await page.waitForFunction(() => window.__rivals?.game);
  expect(await page.evaluate(() => document.querySelector('.scr'))).toBeNull();
});
