import { test, expect } from '@playwright/test';
import fs from 'node:fs';
const SHOTS = process.env.SHOTS_DIR || 'test-results/p14';

test('P14: graphics tier persists + logs, menu/settings/HUD shots, 360px no overflow', async ({ browser }) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const logs = [], errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); else if (m.text().startsWith('[gfx]')) logs.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  await page.fill('.scr input[type=text]', 'Nguyễn Thị Ánh Tuyết');
  await page.click('.scr .btn');
  await page.waitForSelector('.tile');
  await page.screenshot({ path: `${SHOTS}/1-menu.png` });
  await page.click('.bar .ibtn:last-child');
  await page.waitForSelector('.seg.big');
  await page.click('.seg.big button[data-k="H"]');
  await page.screenshot({ path: `${SHOTS}/2-settings.png` });
  expect(logs.at(-1)).toMatch(/tier=H dpr=/);
  expect(await page.evaluate(() => window.__rivals.quality.tier)).toBe('H');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /rivals|save/i.test(k))) || '{}').settings?.gfx)).toBe('H');
  // relay disabled with the reason while RELAY_URL is empty
  const relayBtn = page.locator('.seg button[data-k="relay"]').first();
  if (await relayBtn.isDisabled()) await expect(page.locator('.note').first()).toContainText('Chưa cài máy chủ trung chuyển');
  await page.reload();
  await page.waitForSelector('.tile');
  expect(await page.evaluate(() => window.__rivals.quality.tier)).toBe('H');
  expect(await page.evaluate(() => window.__rivals.quality.locked)).toBe(true);
  await page.setViewportSize({ width: 360, height: 640 });
  for (const go of ['settings', 'online']) {
    await page.evaluate((g) => window.__rivals.screens.go(g), go);
    const r = await page.evaluate(() => { const sc = document.querySelector('.scr'); return { h: sc.scrollWidth > sc.clientWidth, p: document.documentElement.scrollWidth > innerWidth, over: [...sc.querySelectorAll('.body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length }; });
    expect(r).toEqual({ h: false, p: false, over: 0 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.__rivals.screens.go('online'));
  await page.screenshot({ path: `${SHOTS}/3-online.png` });
  await page.goto('/?bot=Dễ&points=11&tier=L&fast=2');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${SHOTS}/4-hud.png` });
  expect(errors).toEqual([]);
});
