import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOTS = process.env.SHOTS_DIR || 'test-results/shots';
const NAME_H = 'Nguyễn Thị Ánh Tuyết Hồng', NAME_G = 'Trần Đức Hoàng Phương';
const save = (name) => `localStorage.setItem('br.save.v1', JSON.stringify({ v: 1, name: ${JSON.stringify(name)} }))`;

// Two browser contexts linked by a loopback transport (Playwright forwards each message), latency injected in-page.
async function pair(browser, qs, viewport = { width: 360, height: 780 }) {
  const mk = async (name) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    await ctx.addInitScript(save(name));
    const page = await ctx.newPage();
    page.errors = [];
    page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
    page.on('pageerror', (e) => page.errors.push(String(e)));
    return page;
  };
  const h = await mk(NAME_H), g = await mk(NAME_G);
  const fwd = (to) => (s) => to.evaluate((x) => window.__netIn && window.__netIn(x), s).catch(() => {});
  await h.exposeFunction('__netOut', fwd(g));
  await g.exposeFunction('__netOut', fwd(h));
  await h.goto(`/?tier=L&net=bridge&role=host&${qs.h || qs}`);
  await h.waitForFunction(() => window.__netIn, null, { timeout: 30000 });
  await g.goto(`/?tier=L&net=bridge&role=guest&${qs.g || qs}`);
  return { h, g };
}
const REC = () => {
  window.__pts = []; let last = '';
  setInterval(() => { const gm = window.__rivals.game; if (!gm) return; const s = gm.rally.state.score.score.join('-'); if (s !== last) { last = s; if (s !== '0-0') window.__pts.push(s); } }, 15);
};

test('online 5-point match through the loopback transport at 120 ms: both screens agree on every point', async ({ browser }) => {
  test.setTimeout(420000);
  const { h, g } = await pair(browser, 'lag=120&points=5&noskill&netbot=D%E1%BB%85');
  for (const p of [h, g]) await p.waitForFunction(() => window.__rivals.game && window.__rivals.game.net, null, { timeout: 30000 });
  await h.evaluate(REC); await g.evaluate(REC);
  const names = await h.evaluate(() => [...document.querySelectorAll('.hud .pill span')].map((e) => e.textContent));
  expect(names[1]).toBe(NAME_G);
  fs.mkdirSync(SHOTS, { recursive: true });
  await h.waitForFunction(() => window.__rivals.game.rally.state.hits > 3, null, { timeout: 90000 });
  await h.screenshot({ path: `${SHOTS}/online-host.png` });
  await g.screenshot({ path: `${SHOTS}/online-guest.png` });
  for (const p of [h, g]) await p.waitForFunction(() => window.__rivals.game.rally.state.score.over, null, { timeout: 380000, polling: 500 });
  const hp = await h.evaluate(() => window.__pts), gp = await g.evaluate(() => window.__pts);
  console.log('ONLINE', JSON.stringify({ hp, gp }));
  expect(gp.map((s) => s.split('-').reverse().join('-'))).toEqual(hp);
  expect(hp.length).toBeGreaterThanOrEqual(5);
  const rtt = await g.evaluate(() => window.__rivals.net.clock.rtt);
  expect(rtt).toBeGreaterThan(200);
  expect(h.errors).toEqual([]); expect(g.errors).toEqual([]);
});

test('version mismatch shows the reload message on both devices', async ({ browser }) => {
  const { h, g } = await pair(browser, { h: 'build=aaa111', g: 'build=bbb222' });
  for (const p of [h, g]) await expect(p.getByText('Hai máy đang dùng bản khác nhau, hãy tải lại trang')).toBeVisible({ timeout: 15000 });
});

test('Đấu Online screen at 360 px: modes, rooms, locked Ghép trận, no overflow', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(save(NAME_H));
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?tier=L');
  await page.getByRole('button', { name: 'Đấu Online' }).click();
  for (const t of ['Đấu thường', 'Không sử dụng skill', 'Tạo phòng', 'Vào']) await expect(page.getByRole('button', { name: t, exact: true })).toBeVisible();
  const mm = page.getByRole('button', { name: 'Ghép trận' });
  await expect(mm).toBeDisabled();
  expect(await mm.locator('svg.lock').count()).toBe(1);
  await page.locator('.codein').fill('ab-c9x');
  await expect(page.locator('.codein')).toHaveValue('ABC9X');
  const over = await page.evaluate(() => [...document.querySelectorAll('.scr *')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible').length);
  expect(over).toBe(0);
  const docW = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(docW).toBeLessThanOrEqual(360);
  // RELAY_URL is empty → `Khác mạng` disabled with the explanation (upgrade2 §6)
  await expect(page.getByRole('button', { name: 'Khác mạng' })).toBeDisabled();
  await expect(page.getByText('Chưa cài máy chủ trung chuyển').first()).toBeVisible();
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/online-lobby.png` });
  expect(errors).toEqual([]);
});
