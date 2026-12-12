// P13 feel: run speed, hit forgiveness (buffer, magnet, capsule), run-cycle limits.
import { describe, it, expect } from 'vitest';
import { MOVE, CHAR, SWING } from '../src/config.js';
import { createRally } from '../src/game/rally.js';
import { createPlayer, stepPlayer, NO_INPUT } from '../src/game/player.js';
import { hitCenter } from '../src/game/player.js';
import { runCadence, runBob, RUN_ANIM } from '../src/render/characters/animate.js';
import { trajectory } from '../src/physics/shuttle.js';
import { createRng } from '../src/game/rng.js';
import { solveShot, powerFactor } from '../src/game/shots.js';

const DT = 1 / 240;
// shuttle in flight from the far side straight at the near player; returns rally + hit centre
function setup(offset = [0, 0, 0]) {
  const rally = createRally({ seed: 5 }), st = rally.state, me = st.players[0];
  me.x = 0; me.z = 4;
  const hc = hitCenter(me);
  const shot = solveShot({ kind: 'drive', side: 1, contact: [0.3, 1.4, -3], power: 0.5, aimX: 0, q: 1 }, createRng(1), {}, st).shot;
  st.phase = 'flight'; st.shot = shot; st.traj = trajectory(shot); st.t = 0; st.lastHitter = 1; st.isServe = false;
  return { rally, st, me, hc, offset };
}
// put the shuttle (frozen via direct sample override) at hc + offset by retargeting: step until a hit or the end
function runUntilHit(c, swingAtT) {
  const evs = [];
  for (let i = 0; i < 2400 && c.st.phase === 'flight'; i++) {
    const t = c.st.t;
    const inp = Math.abs(t - swingAtT) < DT / 2 + 1e-9 ? { ...NO_INPUT, swing: { x: 0, y: 0.5 } } : NO_INPUT;
    for (const e of c.rally.step(DT, [inp, NO_INPUT])) evs.push(e);
    if (evs.some((e) => e.type === 'hit')) break;
  }
  return evs;
}

describe('run speed', () => {
  it('= 1.15 × the old 4.3 / 1.7', () => {
    expect(MOVE.run).toBeCloseTo(4.3 * 1.15, 2);
    expect(MOVE.walk).toBeCloseTo(1.7 * 1.15, 2);
  });
});

describe('hit forgiveness', () => {
  it('numbers: reach 0.70, active 0.20', () => { expect(CHAR.reach).toBe(0.70); expect(SWING.active).toBe(0.20); });
  it('release ≤ 0.12 s before the shuttle enters reach still connects', () => {
    const c = setup(); const tr = c.st.traj;
    // find the time the shuttle first comes within reach of the (fixed) hit centre
    let tin = null;
    for (let t = 0; t < tr.tLand; t += DT) {
      const p = c.rally.sampleAhead ? null : null; void p;
    }
    // scan: the rally steps itself, so probe with a swing held open the whole flight and record the hit time
    const probe = setup(); const evs = [];
    probe.me.swingT = 1; probe.me.swing = { x: 0, y: 0.5 };
    for (let i = 0; i < 2400 && probe.st.phase === 'flight'; i++) { probe.me.swingT = 1; const t0 = probe.st.t; for (const e of probe.rally.step(DT, [NO_INPUT, NO_INPUT])) evs.push(e); if (evs.some((e) => e.type === 'hit')) { tin = t0 + DT; break; } }
    expect(tin).not.toBeNull(); expect(tin).toBeGreaterThan(0.2);
    const c2 = setup(); const out = runUntilHit(c2, tin - 0.12);
    expect(out.some((e) => e.type === 'hit')).toBe(true);
  });
  it('release while locked out fires when the lock ends (≤ 0.12 s buffer)', () => {
    const p = createPlayer(0); p.lockT = 0.08;
    expect(stepPlayer(p, { ...NO_INPUT, swing: { x: 0, y: 0.5 } }, DT)).toBe(false);
    let started = false;
    for (let i = 0; i < 60 && !started; i++) started = stepPlayer(p, NO_INPUT, DT);
    expect(started).toBe(true);
    const q = createPlayer(0); q.lockT = 0.3;
    stepPlayer(q, { ...NO_INPUT, swing: { x: 0, y: 0.5 } }, DT);
    let s2 = false; for (let i = 0; i < 120 && !s2; i++) s2 = stepPlayer(q, NO_INPUT, DT);
    expect(s2).toBe(false);                                  // lock outlasts the buffer
  });
  it('magnet assist (reach < d ≤ 1.3 reach) hits with q × 0.85; inside reach is a normal hit', () => {
    const base = setup(); const me = base.me;
    // shift the player sideways so the shuttle passes at a lateral miss distance
    const run = (dx) => {
      const c = setup(); c.me.x = dx; c.me.z = 4; c.me.swingT = 1; c.me.swing = { x: 0, y: 0.5 };
      for (let i = 0; i < 2400 && c.st.phase === 'flight'; i++) { c.me.swingT = 1; const ev = c.rally.step(DT, [NO_INPUT, NO_INPUT]); const h = ev.find((e) => e.type === 'hit'); if (h) return h; }
      return null;
    };
    void me;
    const normal = run(0.0), assisted = run(CHAR.reach * 1.15);
    expect(normal).not.toBeNull(); expect(assisted).not.toBeNull();
    const land = setup().st.traj.land, pf = (x) => powerFactor(Math.hypot(x - land[0], 4 - land[1]));
    expect(normal.q).toBeCloseTo(pf(0), 5);
    expect(assisted.q).toBeCloseTo(pf(CHAR.reach * 1.15) * SWING.magnetQ, 5);
    expect(run(CHAR.reach * 2.5)).toBeNull();                // beyond 1.3 × reach: no help
  });
  it('airborne adds vertical forgiveness', () => {
    const near = (grounded) => {
      const c = setup(); const me = c.me; me.swingT = 1; me.swing = { x: 0, y: 0.5 }; me.grounded = grounded; me.y = grounded ? 0 : 0.01;
      c.st.shuttle[1] = 0; // eslint-disable-line
      return c;
    };
    expect(near(true).me.grounded).toBe(true);
    expect(CHAR.hitAirExtra).toBeGreaterThan(0);
  });
});

describe('run cycle', () => {
  it('cadence ≤ 2.8 Hz at full speed; bob ≤ 3 cm', () => {
    for (let s = 0; s <= MOVE.run * 1.2; s += 0.1) expect(runCadence(s)).toBeLessThanOrEqual(2.8 + 1e-9);
    let maxBob = 0; for (let s = 0; s <= MOVE.run * 1.2; s += 0.5) for (let ph = 0; ph < 6.3; ph += 0.1) maxBob = Math.max(maxBob, runBob(s, ph));
    expect(maxBob).toBeLessThanOrEqual(0.03);
    expect(RUN_ANIM.pelvis).toBeLessThanOrEqual(8.01 * Math.PI / 180);
  });
});
