import { describe, it, expect } from 'vitest';
import { makeShot, trajectory, solveBySpeed, sample } from '../src/physics/shuttle.js';
import { COURT } from '../src/config.js';
import { createQuality, guessTier } from '../src/render/quality.js';

describe('shuttle', () => {
  it('is deterministic: same Shot twice → identical points', () => {
    const s = makeShot([0.3, 2.4, 5], [3, 9, -14]);
    const a = trajectory(s), b = trajectory(makeShot([0.3, 2.4, 5], [3, 9, -14]));
    expect(a.n).toBe(b.n);
    expect(Buffer.from(a.pts.buffer).equals(Buffer.from(b.pts.buffer))).toBe(true);
  });
  it('terminal velocity ≈ 7 m/s on a long drop', () => {
    const t = trajectory(makeShot([0, 200, 8], [0, 0, 0]));
    // MAX_T = 6 s: fall from 200 m does not land; speed over the last 0.5 s
    const i = t.n, j = i - 120;
    const v = Math.hypot(t.pts[i * 3] - t.pts[j * 3], t.pts[i * 3 + 1] - t.pts[j * 3 + 1], t.pts[i * 3 + 2] - t.pts[j * 3 + 2]) / (120 * t.dt);
    expect(v).toBeGreaterThan(6.8); expect(v).toBeLessThan(7.2);
  });
  it('solveBySpeed lands within 5 cm of target', () => {
    for (const [from, tgt, e, cap] of [
      [[0, 2.4, 5], [1.2, -4.5], 50, 70], [[-1, 1.8, 3], [0.5, -1.2], 32, 22], [[1, 2.6, 2], [-1.5, -5.4], 4, 34],
    ]) {
      const t = trajectory(solveBySpeed(from, tgt, e, cap));
      expect(Math.hypot(t.land[0] - tgt[0], t.land[1] - tgt[1])).toBeLessThan(0.05);
    }
  });
  it('detects the net: low shot hits, high shot clears', () => {
    const low = trajectory(makeShot([0, 1.0, 3], [0, 1, -12]));
    expect(low.hitNet).toBe(true);
    const high = trajectory(makeShot([0, 2.5, 3], [0, 6, -14]));
    expect(high.hitNet).toBe(false);
    expect(COURT.netHeightCenter).toBeGreaterThan(1.5);
  });
  it('sample() interpolates inside the trajectory', () => {
    const t = trajectory(makeShot([0, 2, 5], [0, 5, -10]));
    const p = sample(t, t.tLand / 2);
    expect(p[1]).toBeGreaterThan(0);
  });
});

describe('quality governor', () => {
  const run = (q, ms, secs) => { for (let t = 0; t < secs * 1000; t += ms) q.frame(ms); };
  it('steps down after 4 s of >20 ms frames (render scale first, then tier)', () => {
    const q = createQuality({ tier: 'H' });
    run(q, 30, 4.1); expect(q.scaleMul).toBe(0.75); expect(q.tier).toBe('H');
    run(q, 30, 4.1); expect(q.tier).toBe('M');
  });
  it('does not step up before 10 s of <12 ms frames, then does once', () => {
    const q = createQuality({ tier: 'M' });
    run(q, 8, 8); expect(q.tier).toBe('M');
    run(q, 8, 3); expect(q.tier).toBe('H');
  });
  it('changing antialias is deferred (pendingAA)', () => {
    const q = createQuality({ tier: 'M' });
    run(q, 30, 4.1); run(q, 30, 4.1);
    expect(q.tier).toBe('L'); expect(q.pendingAA).toBe(false);
    expect(q.applyPending()).toBe(false); expect(q.pendingAA).toBe(null);
  });
  it('battery saver forces 30 fps + L settings', () => {
    const q = createQuality({ tier: 'H' }); q.setBatterySaver(true);
    expect(q.settings().fps).toBe(30); expect(q.settings().aa).toBe(false);
  });
  it('guesses L for weak GPUs', () => {
    expect(guessTier({ gpu: 'Mali-G52', cores: 8, mem: 3 })).toBe('L');
  });
});
