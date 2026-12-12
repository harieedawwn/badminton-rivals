import { describe, it, expect } from 'vitest';
import { createQuality } from '../src/render/quality.js';

const feed = (q, ms, secs) => { let ch = false; for (let t = 0; t < secs * 1000; t += ms) ch = q.frame(ms) || ch; return ch; };

describe('quality: player-chosen tier', () => {
  it('choose() sets tier and locks it', () => {
    const q = createQuality({ tier: 'M' });
    q.choose('H'); expect(q.tier).toBe('H'); expect(q.locked).toBe(true);
  });
  it('locked tier never drops; render scale and fps cap still do', () => {
    const q = createQuality({ tier: 'M' }); q.choose('M');
    feed(q, 40, 60);
    expect(q.tier).toBe('M'); expect(q.scaleMul).toBeLessThan(1); expect(q.fpsCap).toBe(30);
  });
  it('unlocked tier still drops', () => {
    const q = createQuality({ tier: 'H' }); feed(q, 40, 60); expect(q.tier).toBe('L');
  });
  it('locked tier never rises', () => {
    const q = createQuality({ tier: 'L' }); q.choose('L'); feed(q, 5, 60); expect(q.tier).toBe('L');
  });
});
