import { test, expect } from '@playwright/test';

const MOVES = { move: [0, -64], swing: [-40, -24], jump: [-80, 0], skill: [-80, 0], pause: [0, 40] };
const read = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.led .c')].map((n) => { const r = n.getBoundingClientRect(); return [n.dataset.ctl, [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]]; })));
const sane = (rects, W, H, tag) => {
  const ids = Object.keys(rects);
  for (const id of ids) {
    const [x, y, w, h] = rects[id];
    expect(x, `${tag} ${id}`).toBeGreaterThanOrEqual(0); expect(y, `${tag} ${id}`).toBeGreaterThanOrEqual(0);
    expect(x + w, `${tag} ${id}`).toBeLessThanOrEqual(W); expect(y + h, `${tag} ${id}`).toBeLessThanOrEqual(H);
    for (const o of ids) if (o !== id) { const [a, b, c, d] = rects[o]; expect(x < a + c && a < x + w && y < b + d && b < y + h, `${tag} ${id}×${o}`).toBe(false); }
  }
};

for (const [W, H] of [[360, 740], [430, 932]]) {
  test(`layout editor ${W}x${H}: drag, save, reload keeps positions, no overlap, inside screen`, async ({ page }) => {
    await page.setViewportSize({ width: W, height: H });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/?tier=L');
    await page.waitForSelector('.scr input[type=text]');
    await page.fill('.scr input[type=text]', 'Nguyễn Thị Ánh Tuyết');
    await page.click('.scr .btn');
    const open = async () => { await page.click('.scr .ibtn'); await page.click('.scr [data-act=layout]'); await page.waitForSelector('.led .c'); };
    await open();
    const before = await read(page);
    sane(before, W, H, 'default');
    for (const [id, [dx, dy]] of Object.entries(MOVES)) {
      const [x, y, w, h] = (await read(page))[id];
      await page.mouse.move(x + w / 2, y + h / 2); await page.mouse.down();
      await page.mouse.move(x + w / 2 + dx / 2, y + h / 2 + dy / 2, { steps: 4 }); await page.mouse.move(x + w / 2 + dx, y + h / 2 + dy, { steps: 4 }); await page.mouse.up();
    }
    const after = await read(page);
    for (const id of Object.keys(MOVES)) expect(after[id], id).not.toEqual(before[id]);
    sane(after, W, H, 'moved');
    await page.click('.led .save');
    await page.reload(); await page.waitForSelector('.scr .ibtn');
    await open();
    expect(await read(page)).toEqual(after);
    await page.click('.led .reset');
    expect(await read(page)).toEqual(before);
    expect(errors).toEqual([]);
  });
}

test('dropping a control on another reverts it (no overlap)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?tier=L');
  await page.waitForSelector('.scr input[type=text]'); await page.fill('.scr input[type=text]', 'Ánh'); await page.click('.scr .btn');
  await page.click('.scr .ibtn'); await page.click('.scr [data-act=layout]'); await page.waitForSelector('.led .c');
  const r = await read(page); const [jx, jy, jw, jh] = r.jump, [sx, sy, sw, sh] = r.swing;
  await page.mouse.move(jx + jw / 2, jy + jh / 2); await page.mouse.down(); await page.mouse.move(sx + sw / 2, sy + sh / 2, { steps: 6 }); await page.mouse.up();
  expect((await read(page)).jump).toEqual(r.jump);
});
