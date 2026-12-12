import { describe, it, expect } from 'vitest';
import { MOVE, SWING, MATCH } from '../src/config.js';
import { createMover, stepMove } from '../src/game/movement.js';
import { createPlayer, stepPlayer, NO_INPUT } from '../src/game/player.js';
import { createScore, pointTo, serveCourtSign, serveIn } from '../src/game/rules.js';
import { classifySwing, powerFactor } from '../src/game/shots.js';
import { createSlowmo } from '../src/game/slowmo.js';
import { createRally } from '../src/game/rally.js';
import { createBot } from '../src/game/bot.js';
import { createRng } from '../src/game/rng.js';

const DT = 1 / 60;

describe('movement', () => {
  it('warm-up only from standstill: walk speed for MOVE.warmup, then accelerates', () => {
    const m = createMover();
    stepMove(m, 1, 0, DT);
    expect(m.speed).toBeCloseTo(MOVE.walk, 5);
    for (let t = DT; t < MOVE.warmup - 1e-9; t += DT) stepMove(m, 1, 0, DT);
    expect(m.speed).toBeCloseTo(MOVE.walk, 5);
    for (let i = 0; i < 30; i++) stepMove(m, 1, 0, DT);
    expect(m.speed).toBeGreaterThan(MOVE.run * 0.95);
  });
  it('instant redirect while moving: keeps magnitude, no new warm-up', () => {
    const m = createMover();
    for (let i = 0; i < 40; i++) stepMove(m, 1, 0, DT);
    const v = m.speed;
    stepMove(m, 0, -1, DT);
    expect(m.vx).toBeCloseTo(0, 6);
    expect(-m.vz).toBeCloseTo(v, 1);
    expect(m.warm).toBeLessThanOrEqual(0);
  });
  it('stops within brakeTime and squeaks on a fast brake', () => {
    const m = createMover(), ev = [];
    for (let i = 0; i < 40; i++) stepMove(m, 1, 0, DT);
    let t = 0;
    while (m.speed > 0) { stepMove(m, 0, 0, DT, null, ev); t += DT; }
    expect(t).toBeLessThanOrEqual(MOVE.brakeTime + DT);
    expect(ev).toContain('brakeSqueak');
  });
  it('sprint drains stamina; slow walk does not', () => {
    const m = createMover();
    for (let i = 0; i < 60; i++) stepMove(m, 1, 0, DT);
    expect(m.stamina).toBeLessThan(100);
    const w = createMover();
    for (let i = 0; i < 60; i++) stepMove(w, 0.5, 0, DT);
    expect(w.stamina).toBe(100);
  });
});

describe('swing', () => {
  it('whiff lock 0.3 s: swings are ignored during the lock, accepted after', () => {
    const p = createPlayer(0), ev = [];
    expect(stepPlayer(p, { ...NO_INPUT, swing: { x: 0, y: 1 } }, DT, ev)).toBe(true);
    let t = 0;
    while (!ev.includes('whiff')) { stepPlayer(p, NO_INPUT, DT, ev); t += DT; }
    expect(t).toBeCloseTo(SWING.active, 1);
    let locked = 0;
    while (!stepPlayer(p, { ...NO_INPUT, swing: { x: 0, y: 1 } }, DT, ev)) locked += DT;
    expect(locked).toBeGreaterThan(SWING.whiffPenalty - 2 * DT);
    expect(locked).toBeLessThan(SWING.whiffPenalty + 2 * DT);
  });
  it('classifies release direction', () => {
    expect(classifySwing(0.1, 0.1, 1)).toBe('drop');
    expect(classifySwing(0.2, 0.9, 1)).toBe('clear');
    expect(classifySwing(0, -1, 1.6)).toBe('smash');
    expect(classifySwing(0, -1, 1.2)).toBe('drive');
    expect(classifySwing(1, 0, 1.6)).toBe('drive');
    expect(powerFactor(0.2)).toBe(1);
    expect(powerFactor(5)).toBe(0.6);
  });
});

describe('rules', () => {
  it('win by 2, cap 15 at 11 / 30 at 21', () => {
    const s = createScore(11);
    for (let i = 0; i < 10; i++) { pointTo(s, 0); pointTo(s, 1); }
    expect(s.over).toBe(false);
    pointTo(s, 0); expect(s.over).toBe(false);     // 11-10
    pointTo(s, 0); expect(s.over).toBe(true);      // 12-10
    const c = createScore(11);
    for (let i = 0; i < 14; i++) { pointTo(c, 0); pointTo(c, 1); }
    expect(c.over).toBe(false);
    pointTo(c, 1); expect(c.over).toBe(true); expect(c.winner).toBe(1); // 14-15 cap
    const t = createScore(21);
    for (let i = 0; i < 29; i++) { pointTo(t, 0); pointTo(t, 1); }
    pointTo(t, 0); expect(t.over).toBe(true); expect(t.score).toEqual([30, 29]);
  });
  it('serve side switches, events and diagonal courts', () => {
    const s = createScore(11, 0);
    expect(serveCourtSign(s)).toBe(1);             // near, even score → right = +x
    expect(pointTo(s, 1)).toContain('switchServe');
    expect(serveCourtSign(s)).toBe(1);             // far, odd score (1) → left = +x for the far player
    const m = createScore(11, 0); m.score = [9, 3];
    expect(pointTo(m, 0)).toContain('matchPoint');
    expect(serveIn([-1, -4], 0, 1)).toBe(true);
    expect(serveIn([1, -4], 0, 1)).toBe(false);    // same side = not diagonal
    expect(serveIn([-1, -1.5], 0, 1)).toBe(false); // short of the short service line
  });
  it('slow-mo accepts only the 3 allowed kinds', () => {
    const sm = createSlowmo({ strict: false });
    expect(sm.request('rally')).toBe(false);
    expect(sm.step(0.1)).toBe(0.1);
    expect(sm.request('matchPoint')).toBe(true);
    expect(sm.step(0.1)).toBeCloseTo(0.025, 6);
  });
});

describe('rally sim', () => {
  it('bot vs bot plays a full game to the end with real rallies', () => {
    const rally = createRally({ winPoints: 11, seed: 3 });
    const rng = createRng(9);
    const bots = [createBot(0, 'Khó', rng), createBot(1, 'Dễ', rng)];
    let hits = 0, t = 0;
    while (rally.state.phase !== 'over' && t < 900) {
      const ev = rally.step(DT, [bots[0].think(rally), bots[1].think(rally)]);
      for (const e of ev) if (e.type === 'hit') hits++;
      t += DT;
    }
    const s = rally.state.score;
    expect(s.over).toBe(true);
    expect(Math.max(...s.score)).toBeGreaterThanOrEqual(MATCH.winPoints);
    expect(hits / rally.state.rallyCount).toBeGreaterThan(2);   // not serve-and-miss
  });
});
