// docs/spec/skills.md conflict table — every row — plus slow-mo strictness and a bot-vs-bot smoke run per skill.
import { describe, it, expect, afterEach } from 'vitest';
import { COURT, COURT_HALF_LEN, CONTROL, SKILLS, STAMINA } from '../src/config.js';
import { createRally } from '../src/game/rally.js';
import { createSlowmo } from '../src/game/slowmo.js';
import { createSkills } from '../src/skills/manager.js';
import { SKILL_LIST } from '../src/skills/registry.js';
import { solveShot } from '../src/game/shots.js';
import { trajectory } from '../src/physics/shuttle.js';
import { createRng } from '../src/game/rng.js';
import { createBot } from '../src/game/bot.js';
import { NO_INPUT } from '../src/game/player.js';

const DT = 1 / 240;
function setup(ids, bots = [false, false]) {
  const hooks = [{}, {}];
  const rally = createRally({ seed: 3, hooks });
  const slowmo = createSlowmo();
  const sk = createSkills({ rally, slowmo, ids, bots, seed: 3 });
  hooks[0] = sk.hooks[0]; hooks[1] = sk.hooks[1];
  return { rally, slowmo, sk, st: rally.state };
}
// one fixed step through the same pipeline as src/game/index.js
function step({ rally, sk }, inputs = [NO_INPUT, NO_INPUT], dt = DT) {
  const pre = [];
  const ins = sk.filterInputs(inputs, dt, pre);
  const ev = rally.step(dt, ins);
  for (const e of pre) ev.push(e);
  sk.tick(dt, dt, ev);
  return ev;
}
// put a shot by `side` in flight (as if just hit)
function fly(st, shot) { st.phase = 'flight'; st.shot = shot; st.traj = trajectory(shot); st.t = 0; st.lastHitter = shot.by; st.isServe = false; }
// far player (side 1) jump-smash at the near half, optionally through its skill hooks
function farSmash(ctx, x = 0.8) {
  const res = solveShot({ kind: 'smash', side: 1, contact: [x, 2.3, -1.6], power: 1, aimX: 0, q: 1 }, createRng(1), ctx.sk.hooks[1], ctx.st);
  return res.shot;
}
const nearSwing = (o = {}) => ({ ...NO_INPUT, swing: { x: 0, y: 0.5 }, ...o });

afterEach(() => { COURT.halfLen = COURT_HALF_LEN; });

describe('slow-motion', () => {
  it('requests outside the 3 kinds throw in dev', () => {
    const sm = createSlowmo();
    expect(() => sm.request('rally')).toThrow();
    expect(() => sm.request('flash')).toThrow();
    for (const k of ['apexSmash', 'chantActivate', 'matchPoint']) expect(sm.request(k)).toBe(true);
  });
});

describe('conflict table', () => {
  function fireShot(ctx) {
    ctx.st.players[1].mover.stamina = STAMINA.max;
    expect(ctx.sk.activate(1)).toBe(true);
    for (let t = 0; t < SKILLS.fire.tell + 0.05; t += DT) step(ctx);
    const shot = farSmash(ctx);
    expect(shot.flags.fire && shot.flags.unblockableByNormalHit && shot.flags.hidePreview).toBe(true);
    return shot;
  }

  it('Fire vs Flash: the Flash return is allowed and resets the fire flag', () => {
    const ctx = setup(['flash', 'fire']);
    const shot = fireShot(ctx);
    fly(ctx.st, shot);
    const me = ctx.st.players[0]; me.x = -2.9; me.z = 6.2;          // far corner: can't run there in time
    let flashed = false, knocked = false;
    for (let i = 0; i < 400 && ctx.st.phase === 'flight' && !flashed; i++) {
      const ev = step(ctx, [{ ...NO_INPUT, skill: true }, NO_INPUT]);
      if (ev.some((e) => e.type === 'knocked')) knocked = true;
      if (ctx.st.lastHitter === 0) flashed = true;
    }
    expect(knocked).toBe(false);
    expect(flashed).toBe(true);
    expect(ctx.st.shot.by).toBe(0);
    expect(ctx.st.shot.flags.fire).toBe(false);
    expect(ctx.st.shot.flags.unblockableByNormalHit).toBe(false);
  });

  it('Flash with invalid timing: no teleport, no cost', () => {
    const ctx = setup(['flash', null]);
    const me = ctx.st.players[0], x = me.x, s = me.mover.stamina;
    step(ctx, [{ ...NO_INPUT, skill: true }, NO_INPUT]);              // serve phase: nothing incoming
    expect([me.x, me.mover.stamina, ctx.sk.slots[0].cd]).toEqual([x, s, 0]);
  });

  for (const id of ['giant', 'endless', 'robot']) {
    it(`Fire vs ${id}: still a normal hit → racket knocked, point to the fire player`, () => {
      const ctx = setup([id, 'fire']);
      const shot = fireShot(ctx);
      expect(ctx.sk.activate(0)).toBe(true);
      fly(ctx.st, shot);
      const me = ctx.st.players[0];
      let ev = [];
      for (let i = 0; i < 600 && ctx.st.phase === 'flight'; i++) {
        const y = ctx.st.shuttle[1];
        if (ctx.st.shuttle[2] > 0.4 && y < 1.4) {                 // stand under it and swing (raw rally input: a normal hit)
          me.x = ctx.st.shuttle[0]; me.z = ctx.st.shuttle[2] + CONTROL.forwardOffset;
          ev = ctx.rally.step(DT, [nearSwing(), NO_INPUT]);
        } else ev = ctx.rally.step(DT, [NO_INPUT, NO_INPUT]);
        if (ev.some((e) => e.type === 'knocked')) break;
      }
      expect(ev.find((e) => e.type === 'knocked')).toBeTruthy();
      expect(ev.find((e) => e.type === 'point').side).toBe(1);
      expect(me.knocked).toBe(true);
    });
  }

  it('Illusion: visual never changes the trajectory; preview hidden for both visual types', () => {
    const ctx = setup(['mirage', null]);
    expect(ctx.sk.activate(0)).toBe(true);
    const base = { side: 0, contact: [0, 2.0, 1.8], power: 1, aimX: 0.2, q: 1 };
    const down = solveShot({ ...base, kind: 'smash', swingY: -1 }, createRng(1), ctx.sk.hooks[0], ctx.st);
    const up = solveShot({ ...base, kind: 'clear', swingY: 1 }, createRng(1), ctx.sk.hooks[0], ctx.st);
    expect([down.shot.visualAnimation, down.shot.type]).toEqual(['smash', 'drop']);
    expect([up.shot.visualAnimation, up.shot.type]).toEqual(['drop', 'clear']);
    for (const r of [down, up]) {
      expect(r.shot.flags.hidePreview).toBe(true);
      const again = trajectory({ ...r.shot, visualAnimation: r.shot.visualAnimation === 'smash' ? 'drop' : 'smash' });
      expect(again.land).toEqual(r.traj.land);
      expect(again.tLand).toBe(r.traj.tLand);
    }
    expect(Math.abs(down.traj.land[1])).toBeLessThan(1.6);               // dead net drop
    expect(Math.abs(up.traj.land[1])).toBeGreaterThan(5);                // flat attack clear to the baseline
    // through the rally: landing ring hidden for the opponent
    ctx.st.phase = 'flight';
    const nearServe = setup(['mirage', null]); nearServe.sk.activate(0);
    const r2 = solveShot({ ...base, kind: 'clear', swingY: 1 }, createRng(2), nearServe.sk.hooks[0], nearServe.st);
    expect(r2.shot.flags.hidePreview).toBe(true);
  });

  it('Chant: disabled while the opponent is airborne; a jump during the intro still gets the reflex', () => {
    const ctx = setup(['chant', null]);
    const opp = ctx.st.players[1];
    opp.grounded = false; opp.y = 0.4;
    expect(ctx.sk.canUse(0)).toBe(false);
    expect(ctx.sk.activate(0)).toBe(false);
    opp.grounded = true; opp.y = 0;
    expect(ctx.sk.activate(0)).toBe(true);
    expect(ctx.slowmo.active).toBe('chantActivate');
    opp.grounded = false; opp.y = 0.3; opp.vy = 2;                        // jumps during the intro
    const d = ctx.sk.chant.dir, push = { ...NO_INPUT, mx: d[0], mz: d[1] };
    for (let t = 0; t < SKILLS.chant.read + SKILLS.chant.window + 0.05; t += 1 / 60) step(ctx, [push, NO_INPUT], 1 / 60);
    expect(ctx.st.players[0].frozen).toBe(false);
    expect(opp.frozen).toBe(true);                                        // no push → frozen even though airborne
  });

  it('Frozen player cannot activate skills; their cooldowns keep ticking', () => {
    const ctx = setup(['chant', 'giant']);
    ctx.sk.slots[1].cd = 5;
    expect(ctx.sk.activate(0)).toBe(true);
    for (let t = 0; t < 0.7; t += 1 / 60) step(ctx, [NO_INPUT, NO_INPUT], 1 / 60);
    expect(ctx.st.players[1].frozen).toBe(true);
    const cd = ctx.sk.slots[1].cd;
    ctx.sk.slots[1].cd = 0;
    expect(ctx.sk.activate(1)).toBe(false);
    ctx.sk.slots[1].cd = cd;
    step(ctx, [NO_INPUT, { ...NO_INPUT, skill: true }], 0.5);
    expect(ctx.sk.slots[1].activeT).toBe(0);
    expect(ctx.sk.slots[1].cd).toBeCloseTo(cd - 0.5, 5);
  });

  it('Robot during freeze: frozen wins (AI paused)', () => {
    const ctx = setup(['robot', null]);
    expect(ctx.sk.activate(0)).toBe(true);
    const me = ctx.st.players[0];
    me.frozen = true; ctx.sk.slots[0].frozenT = 1;
    const out = ctx.sk.filterInputs([{ ...NO_INPUT, mx: 1 }, NO_INPUT], DT, []);
    expect(out[0]).toBe(NO_INPUT);
    const x = me.x;
    for (let i = 0; i < 60; i++) step(ctx);
    expect(me.x).toBe(x);
  });

  it('Void: one at a time; ends early when the match ends; court bounds restore after the rally', () => {
    const ctx = setup(['void', 'void']);
    ctx.sk.fillMeter(0); ctx.sk.fillMeter(1);
    expect(ctx.sk.activate(0)).toBe(true);
    expect(COURT.halfLen).toBe(SKILLS.void.halfLen);
    expect(ctx.sk.activate(1)).toBe(false);                               // a second Void can't start
    // match end
    ctx.sk.tick(DT, DT, [{ type: 'over', winner: 0 }]);
    expect(ctx.sk.world.voidOn).toBe(false);
    expect(ctx.sk.slots[0].activeT).toBe(0);
    expect(COURT.halfLen).toBe(COURT_HALF_LEN);
    // expiry mid-rally keeps the square court until the rally is over
    ctx.sk.fillMeter(1);
    expect(ctx.sk.activate(1)).toBe(true);
    ctx.st.phase = 'flight';
    ctx.sk.end(1);
    ctx.sk.tick(DT, DT, []);
    expect(COURT.halfLen).toBe(SKILLS.void.halfLen);
    ctx.st.phase = 'point';
    ctx.sk.tick(DT, DT, []);
    expect(COURT.halfLen).toBe(COURT_HALF_LEN);
  });

  it('Void meter: +4 per smash ≥ 30 m/s, +8 per point won, max 100', () => {
    const ctx = setup(['void', null]);
    ctx.sk.tick(DT, DT, [{ type: 'hit', side: 0, kind: 'smash', actual: 'smash', speed: 31 }, { type: 'hit', side: 0, actual: 'smash', speed: 20 }, { type: 'point', side: 0 }]);
    expect(ctx.sk.slots[0].meter).toBe(12);
    for (let i = 0; i < 20; i++) ctx.sk.tick(DT, DT, [{ type: 'point', side: 0 }]);
    expect(ctx.sk.slots[0].meter).toBe(100);
  });
});

describe('every skill survives a bot-vs-bot rally run', () => {
  for (const def of SKILL_LIST) {
    it(def.id, () => {
      const hooks = [{}, {}];
      const rally = createRally({ seed: 11, hooks, winPoints: 21 });
      const slowmo = createSlowmo();
      const sk = createSkills({ rally, slowmo, ids: [def.id, def.id], bots: [true, true], botLevel: 'Khó', seed: 11 });
      hooks[0] = sk.hooks[0]; hooks[1] = sk.hooks[1];
      sk.fillMeter(0); sk.fillMeter(1);
      const bots = [createBot(0, 'Khó', createRng(1)), createBot(1, 'Khó', createRng(2))];
      let uses = 0;
      for (let i = 0; i < 60 * 90; i++) {
        const dt = slowmo.step(1 / 60), pre = [];
        const ins = sk.filterInputs([bots[0].think(rally), bots[1].think(rally)], 1 / 60, pre);
        const ev = rally.step(dt, ins);
        sk.tick(dt, 1 / 60, ev.concat(pre));
        if (rally.state.score.over) break;
      }
      uses = sk.slots[0].uses + sk.slots[1].uses;
      expect(rally.state.rallyCount).toBeGreaterThan(2);
      if (!['flash'].includes(def.id)) expect(uses).toBeGreaterThan(0);
    });
  }
});

describe('P12 fixes', () => {
  it('bot random skill never Master or Legendary (500 seeds)', async () => {
    const { pickBotSkill } = await import('../src/game/index.js');
    const tiers = Object.fromEntries(SKILL_LIST.map((s) => [s.id, s.tier]));
    for (let seed = 1; seed <= 500; seed++) expect(['normal', 'rare']).toContain(tiers[pickBotSkill(seed)]);
  });

  it('Void + giant: 200 random shots land inside the shrunken court', () => {
    const ctx = setup(['giant', 'void']);
    ctx.sk.fillMeter(1); ctx.sk.activate(1);
    ctx.sk.fillMeter && 0; ctx.sk.activate(0, true);
    const rng = createRng(11), kinds = ['smash', 'clear', 'drop', 'drive'];
    const zMax = SKILLS.void.halfLen, bad = [];
    for (let i = 0; i < 200; i++) {
      const side = i % 2, kind = kinds[i % 4];
      const contact = [(rng.next() - 0.5) * 4, (kind === 'smash' ? CONTROL.smashMinH : 1) + rng.next() * 1.2, (side === 0 ? 1 : -1) * (0.6 + rng.next() * 2)];
      const { traj } = solveShot({ kind, side, contact, power: rng.next(), aimX: rng.next() * 2 - 1, q: 1 }, createRng(i + 1), ctx.sk.hooks[side], ctx.st);
      const [lx, lz] = traj.land;
      if (!traj.hitNet && (Math.abs(lz) > zMax || Math.abs(lx) > COURT.singlesHalfWidth)) bad.push([kind, side, contact.map((v) => +v.toFixed(2)), +lx.toFixed(2), +lz.toFixed(2), traj.hitNet]);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
});
