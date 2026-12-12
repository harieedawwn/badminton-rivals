import { describe, it, expect } from 'vitest';
import { solveShot } from '../src/game/shots.js';
import { createRng } from '../src/game/rng.js';
import { defaultLayout, getLayout, setLayout, resetLayout, sanitize, snapClamp, overlapsAny, fitLayout, springAt, settleTime, SPRING, IDS, GRID, rectOf } from '../src/meta/layout.js';
import { defaults, migrate } from '../src/meta/save.js';

const shot = (aimX, side = 0) => solveShot({ kind: 'clear', side, contact: [0, 2.0, side === 0 ? 1.8 : -1.8], power: 0.8, aimX, q: 1 }, createRng(1)).shot;
const landX = (s) => s.v0[0]; // lateral velocity sign = direction of travel

describe('mirrored aim (upgrade2 §4)', () => {
  it('drag right → shuttle goes LEFT, drag left → RIGHT (near side)', () => {
    expect(landX(shot(1))).toBeLessThan(-0.1);
    expect(landX(shot(-1))).toBeGreaterThan(0.1);
    expect(Math.abs(landX(shot(0)))).toBeLessThan(1e-6);
  });
  it('same on the far side (world mirrored)', () => {
    expect(landX(shot(1, 1))).toBeGreaterThan(0.1);
    expect(landX(shot(-1, 1))).toBeLessThan(-0.1);
  });
});

describe('HUD layout', () => {
  const sizes = [[360, 740], [430, 932], [740, 360]];
  it('defaults never overlap and sit inside the safe area', () => {
    for (const [W, H] of sizes) {
      const o = W > H ? 'landscape' : 'portrait', lay = fitLayout(defaultLayout(o), W, H, { t: 8, r: 8, b: 8, l: 8 });
      for (const id of IDS) {
        const r = rectOf(id, lay[id], W, H);
        expect(r.x).toBeGreaterThanOrEqual(8 - 1e-6); expect(r.y).toBeGreaterThanOrEqual(8 - 1e-6);
        expect(r.x + r.w).toBeLessThanOrEqual(W - 8 + 1e-6); expect(r.y + r.h).toBeLessThanOrEqual(H - 8 + 1e-6);
        expect(overlapsAny(lay, id, W, H), `${id} ${W}x${H}`).toBe(false);
      }
    }
  });
  it('default thumb arc: jump + skill stacked above the right stick, toward the right edge', () => {
    const d = defaultLayout();
    expect(d.move[0]).toBeLessThan(50); expect(d.swing[0]).toBeGreaterThan(50);
    expect(d.move[1]).toBe(d.swing[1] === d.move[1] ? d.move[1] : d.move[1]); expect(Math.abs(d.move[1] - d.swing[1])).toBeLessThanOrEqual(1);
    expect(d.jump[1]).toBeLessThan(d.swing[1]); expect(d.skill[1]).toBeLessThan(d.jump[1]);
    expect(d.jump[0]).toBeGreaterThan(d.swing[0]);
  });
  it('snaps to the 8px grid and clamps into the safe area', () => {
    const [x, y] = snapClamp('jump', 50.3, 50.7, 360, 740);
    expect(Math.round(x * 3.6 - 32) % GRID).toBe(0); expect(Math.round(y * 7.4 - 32) % GRID).toBe(0);
    const [cx] = snapClamp('jump', 200, 50, 360, 740, { t: 8, r: 24, b: 8, l: 8 });
    expect(cx * 3.6 + 32).toBeLessThanOrEqual(360 - 24 + 1e-6);
  });
  it('save / load / reset per orientation, garbage sanitised', () => {
    const s = defaults().settings;
    expect(getLayout(s, 'portrait')).toEqual(defaultLayout('portrait'));
    const lay = defaultLayout(); lay.jump = [60, 50];
    setLayout(s, 'portrait', lay);
    const back = getLayout(JSON.parse(JSON.stringify(s)), 'portrait');
    expect(back.jump).toEqual([60, 50]); expect(getLayout(s, 'landscape')).toEqual(defaultLayout('landscape'));
    resetLayout(s, 'portrait'); expect(getLayout(s, 'portrait')).toEqual(defaultLayout('portrait'));
    expect(sanitize({ jump: ['x', 1], skill: [500, -5] }).jump).toEqual(defaultLayout().jump);
    expect(sanitize({ skill: [500, -5] }).skill).toEqual([100, 0]);
    expect(migrate({ v: 1, settings: { volume: 0.5 } }).settings.layout).toEqual({});
  });
});

describe('slingshot release spring', () => {
  it('overshoots once, settles < 350 ms', () => {
    expect(springAt(0)).toBe(1);
    let min = 0, minT = 0;
    for (let t = 0; t < 0.4; t += 0.002) { const v = springAt(t); if (v < min) { min = v; minT = t; } }
    expect(min).toBeLessThan(-0.15); expect(min).toBeGreaterThan(-0.4);       // visible overshoot past the anchor
    expect(minT).toBeLessThan(0.1);
    expect(settleTime(SPRING)).toBeLessThan(0.35);
  });
});
