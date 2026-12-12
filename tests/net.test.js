// P07 netcode: two sessions over an in-memory link with injected one-way latency, virtual time (fake timers).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createOnlineSession } from '../src/net/session.js';
import { createRally } from '../src/game/rally.js';
import { createSlowmo } from '../src/game/slowmo.js';
import { createSkills } from '../src/skills/manager.js';
import { createBot } from '../src/game/bot.js';
import { createRng } from '../src/game/rng.js';
import { NO_INPUT } from '../src/game/player.js';
import { makeCode, validCode, mirrorShot } from '../src/net/protocol.js';
import { trajectory, makeShot } from '../src/physics/shuttle.js';

const STEP = 1 / 60;
function link(lagMs) {
  const mk = () => ({ onMessage: null, close() {}, other: null,
    send(m) { const s = JSON.stringify(m), o = this.other; setTimeout(() => o.onMessage && o.onMessage(JSON.parse(s)), lagMs); } });
  const a = mk(), b = mk(); a.other = b; b.other = a; return [a, b];
}
function side(cfg, { level, skill, seed, input }) {
  const { net } = cfg;
  const hooks = [{}, {}];
  const rally = createRally({ winPoints: cfg.points, seed: cfg.seed + seed, hooks, firstServer: cfg.firstServer, ...net.rallyOpts });
  const slowmo = createSlowmo({ strict: true });
  const skills = cfg.noSkill ? null : createSkills({ rally, slowmo: null, ids: [skill, net.remoteSkill], bots: [false, false], remote: [false, true], onReflex: net.onReflex, seed: 3 });
  if (skills) { skills.setSlowmo(slowmo); hooks[0] = skills.hooks[0]; hooks[1] = skills.hooks[1]; }
  const bot = createBot(0, level, createRng(seed * 11 + 1));
  const g = { rally, skills, slowmo }, points = [];
  g.step = () => {
    const dt = slowmo.step(STEP);
    const pre = net.beforeStep(g);
    let human = input ? input(g, bot) : bot.think(rally);
    human = net.nearInput(human, g);
    let ev;
    if (skills) { const inputs = skills.filterInputs([human, null], STEP, pre); ev = rally.step(dt, inputs); for (const e of pre) ev.push(e); skills.tick(dt, STEP, ev); }
    else { ev = rally.step(dt, [human, NO_INPUT]); for (const e of pre) ev.push(e); }
    net.afterStep(ev, g, dt);
    for (const e of ev) if (e.type === 'point') points.push([...rally.state.score.score]);
  };
  g.points = points;
  return g;
}
async function connect(lag, opts = {}, a = {}, b = {}) {
  const [ta, tb] = link(lag);
  const started = {};
  const host = createOnlineSession({ transport: ta, host: true, name: 'Nguyễn Thị Ánh Tuyết', skill: a.skill ?? null, noSkill: !!opts.noSkill, points: opts.points ?? 5, onEnd: opts.onEnd,
    onStart: (cfg) => { started.h = side(cfg, { level: 'Khó', skill: a.skill ?? null, seed: 1, input: a.input }); } });
  const guest = createOnlineSession({ transport: tb, host: false, name: 'Trần Đức Hoàng', skill: b.skill ?? null,
    onStart: (cfg) => { started.g = side(cfg, { level: 'Khó', skill: b.skill ?? null, seed: 2, input: b.input }); } });
  for (let i = 0; i < 400 && !(started.h && started.g); i++) await vi.advanceTimersByTimeAsync(10);
  return { host, guest, h: started.h, g: started.g, tb };
}
async function run(m, seconds, until) {
  for (let i = 0; i < seconds * 60; i++) {
    m.h.step(); m.g.step();
    await vi.advanceTimersByTimeAsync(1000 / 60);
    if (until && until()) break;
  }
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); });

describe('protocol', () => {
  it('room codes use A–Z without I/O and digits 2–9', () => {
    for (let i = 0; i < 200; i++) { const c = makeCode(); expect(validCode(c)).toBe(true); expect(c).not.toMatch(/[IO01]/); }
  });
  it('a mirrored shot lands exactly on the mirrored point', () => {
    const s = makeShot([1.1, 1.2, 4.3], [-2.3, 6.1, -14.2]);
    const a = trajectory(s), b = trajectory(mirrorShot(s));
    expect(b.land[0]).toBe(-a.land[0]); expect(b.land[1]).toBe(-a.land[1]); expect(b.tLand).toBe(a.tLand);
  });
});

describe('online match', () => {
  it('handshake: clock synced, guest adopts the host mode', async () => {
    const m = await connect(120, { noSkill: true });
    expect(m.h && m.g).toBeTruthy();
    expect(m.guest.clock.samples).toBe(8);
    expect(Math.abs(m.guest.clock.rtt - 240)).toBeLessThan(20);
    expect(m.g.skills).toBe(null);
    m.host.finish('quit');
  });

  it('5-point match at 120 ms one-way: both devices agree on every point', async () => {
    const m = await connect(120, { noSkill: true, points: 5 });
    await run(m, 400, () => m.h.rally.state.score.over && m.g.rally.state.score.over);
    const hp = m.h.points, gp = m.g.points;
    expect(m.h.rally.state.score.over).toBe(true);
    expect(m.g.rally.state.score.over).toBe(true);
    const hs = m.h.rally.state.score.score, gs = m.g.rally.state.score.score;
    expect([gs[1], gs[0]]).toEqual(hs);
    expect(Math.max(...hs)).toBeGreaterThanOrEqual(5);
    expect(hp.length).toBe(hs[0] + hs[1]);
    // every point, in order, mirrored (host [me, them] = guest [them, me])
    expect(gp.map(([a, b]) => [b, a])).toEqual(hp);
    m.host.finish('quit');
  });

  it('chant at 300 ms one-way: players who push correctly are never frozen', async () => {
    let fired = false;
    const pusher = (who) => (g, bot) => {
      const ch = g.skills.chant;
      if (ch.on) return { ...NO_INPUT, mx: ch.dir[0], mz: ch.dir[1] };
      if (who === 'h' && !fired && g.rally.state.phase === 'flight' && g.skills.canUse(0)) { fired = true; return { ...bot.think(g.rally), skill: true }; }
      return bot.think(g.rally);
    };
    const m = await connect(300, {}, { skill: 'chant', input: pusher('h') }, { skill: 'wind', input: pusher('g') });
    let seenH = false, seenG = false, frozen = false;
    await run(m, 20, () => {
      seenH ||= m.h.skills.chant.on; seenG ||= m.g.skills.chant.on;
      for (const s of [m.h, m.g]) for (const p of s.rally.state.players) frozen ||= p.frozen;
      return seenH && seenG && !m.h.skills.chant.on && !m.g.skills.chant.on && m.h.skills.chant.t > 2;
    });
    await run(m, 2);
    for (const s of [m.h, m.g]) for (const p of s.rally.state.players) frozen ||= p.frozen;
    expect(seenH && seenG).toBe(true);
    expect(frozen).toBe(false);
    m.host.finish('quit');
  });

  it('chant: a player who does not push is frozen on both screens', async () => {
    let fired = false;
    const hIn = (g, bot) => {
      const ch = g.skills.chant;
      if (ch.on) return { ...NO_INPUT, mx: ch.dir[0], mz: ch.dir[1] };
      if (!fired && g.rally.state.phase === 'flight' && g.skills.canUse(0)) { fired = true; return { ...bot.think(g.rally), skill: true }; }
      return bot.think(g.rally);
    };
    const gIn = (g, bot) => (g.skills.chant.on ? NO_INPUT : bot.think(g.rally));
    const m = await connect(300, {}, { skill: 'chant', input: hIn }, { skill: null, input: gIn });
    let gFrozenG = false, gFrozenH = false, hFrozen = false;
    await run(m, 20, () => {
      gFrozenG ||= m.g.rally.state.players[0].frozen; gFrozenH ||= m.h.rally.state.players[1].frozen;
      hFrozen ||= m.h.rally.state.players[0].frozen || m.g.rally.state.players[1].frozen;
      return gFrozenG && gFrozenH;
    });
    expect(gFrozenG).toBe(true);
    expect(gFrozenH).toBe(true);
    expect(hFrozen).toBe(false);
    m.host.finish('quit');
  });

  it('silence for 8 s ends the match as "left"; a short gap does not', async () => {
    const ends = [];
    const m = await connect(50, { noSkill: true, onEnd: (w) => ends.push(w) });
    await run(m, 1);
    const send = m.tb.send; m.tb.send = () => {};     // guest's packets are lost
    await vi.advanceTimersByTimeAsync(4000);
    expect(ends).toEqual([]);                          // still inside the 8 s reconnect window
    m.tb.send = send; await run(m, 1);                 // back
    m.tb.send = () => {};
    await vi.advanceTimersByTimeAsync(9000);
    expect(ends).toContain('left');
  });
});
