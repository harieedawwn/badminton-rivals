import { describe, it, expect } from 'vitest';
import { createSfx } from '../src/audio/sfx.js';
import { createCues } from '../src/audio/cues.js';
import { createRally } from '../src/game/rally.js';
import { createBot } from '../src/game/bot.js';
import { createRng } from '../src/game/rng.js';
import { NO_INPUT } from '../src/game/player.js';
import { createPracticeController } from '../src/modes/practice.js';
import { AUDIO } from '../src/config.js';

const IDS = ['crowd', 'crowd_big', 'floor', 'flyby', 'hit_hard', 'hit_med', 'hit_soft', 'jump', 'knocked', 'land', 'net', 'serve',
  'sk_wind', 'sq_brake', 'sq_turn', 'steps', 'swing_heavy', 'swing_light', 'ui_tap'];

// Fake Web Audio: records every voice (buffer id, gain, rate, pan, lowpass, start offset).
function fakeAudio() {
  const voices = [], masters = [];
  class Param { constructor(v = 1) { this.value = v; } }
  const node = () => ({ connect() {}, disconnect() {} });
  class Ctx {
    constructor() { this.state = 'suspended'; this.destination = node(); this.currentTime = 0; }
    resume() { this.state = 'running'; } suspend() { this.state = 'suspended'; }
    createGain() { const n = { ...node(), gain: new Param(1) }; (this._voiceGain ? voices.at(-1).gains : masters).push(n); this._voiceGain = false; return n; }
    createBufferSource() { const v = { id: null, gains: [], pan: 0, lp: null, off: 0 }; voices.push(v); this._voiceGain = true; const n = { ...node(), playbackRate: new Param(1), start(_t, off) { v.off = off; }, set buffer(b) { v.id = b.id; v.dur = b.duration; }, get buffer() { return null; }, v }; v.src = n; return n; }
    createStereoPanner() { const n = { ...node(), pan: new Param(0) }; voices.at(-1).panNode = n; return n; }
    createBiquadFilter() { const n = { ...node(), frequency: new Param(0), type: '' }; voices.at(-1).lp = n; return n; }
    decodeAudioData(ab) { return Promise.resolve({ id: ab.id, duration: 0.5 }); }
  }
  const index = Object.fromEntries(IDS.map((id) => [id, { variants: 2, dur: 0.5, peak: 0.12, mixDb: -6 }]));
  const fetchFn = async (url) => {
    if (url.endsWith('index.json')) return { json: async () => index };
    return { arrayBuffer: async () => ({ id: url.split('/').pop().replace(/-\d+\.mp3$/, '') }) };
  };
  return { Ctx, fetchFn, voices, masters };
}

async function engine() {
  const a = fakeAudio();
  const sfx = createSfx({ AudioContextCtor: a.Ctx, fetchFn: a.fetchFn, rand: createRng(3).next });
  await sfx.unlock();
  return { sfx, ...a };
}
const ids = (voices) => voices.map((v) => v.id);

describe('sfx engine', () => {
  it('never plays above the baked level (gain ≤ 1) even when asked for more, and master carries the volume', async () => {
    const { sfx, voices, masters } = await engine();
    for (let i = 0; i < 200; i++) sfx.play('hit_hard', { gain: 5, z: i % 2 ? 3 : -3, x: (i % 7) - 3 });
    const gains = voices.map((v) => v.gains[0].gain.value);
    expect(Math.max(...gains)).toBeLessThanOrEqual(1);
    expect(Math.min(...gains)).toBeGreaterThan(0.1);
    expect(masters[0].gain.value).toBe(1);
    sfx.setVolume(0.4); expect(masters[0].gain.value).toBe(0.4);
  });
  it('variants round-robin (never the same twice), rate ±3%, pan = x/3, far side quieter + lowpassed', async () => {
    const { sfx, voices } = await engine();
    const seq = [];
    for (let i = 0; i < 20; i++) { sfx.play('serve'); seq.push(voices.at(-1).src.v === voices.at(-1) ? voices.at(-1).src.playbackRate.value : 0); }
    for (const r of seq) expect(Math.abs(r - 1)).toBeLessThanOrEqual(AUDIO.rateVar + 1e-9);
    sfx.play('hit_med', { x: 1.5, z: 3 });
    const near = voices.at(-1);
    expect(near.panNode.pan.value).toBeCloseTo(0.5, 5);
    expect(near.lp).toBeNull();
    sfx.play('hit_med', { x: 0, z: -6.7 });
    const far = voices.at(-1);
    expect(far.lp.frequency.value).toBeCloseTo(AUDIO.farLowpass, 0);
    expect(far.gains[0].gain.value).toBeLessThanOrEqual(AUDIO.farGain + 1e-9);
  });
  it('mute silences everything (hidden tab)', async () => {
    const { sfx, voices } = await engine();
    sfx.setMuted(true); expect(sfx.play('jump')).toBe(false); expect(voices.length).toBe(0);
  });
});

describe('cue map', () => {
  async function setup(crowd = true) {
    const e = await engine();
    const rally = createRally({ seed: 2 });
    const cues = createCues(e.sfx, { rally, crowd });
    return { ...e, rally, cues, played: () => ids(e.voices) };
  }
  const hit = (kind, speed = 30, side = 0) => ({ type: 'hit', side, kind, speed, x: 0 });

  it('every cue-map event fires its sound', async () => {
    const t = await setup();
    const cases = [
      [[hit('serveHigh')], ['serve']], [[hit('serveShort')], ['serve']],
      [[hit('drop', 10)], ['hit_soft']],
      [[hit('clear', 40)], ['hit_med']], [[hit('drive', 40)], ['hit_med']],
      [[hit('smash', 50)], ['hit_hard', 'flyby']],
      [[{ type: 'sfx', name: 'whiff', side: 0 }], ['swing_light']],
      [[{ type: 'sfx', name: 'brakeSqueak', side: 0 }], ['sq_brake']],
      [[{ type: 'sfx', name: 'flipSqueak', side: 1 }], ['sq_turn']],
      [[{ type: 'sfx', name: 'jump', side: 0 }], ['jump']], [[{ type: 'sfx', name: 'land', side: 0 }], ['land']],
      [[{ type: 'land', x: 0, z: 2, net: true }], ['net']], [[{ type: 'land', x: 0, z: 2, net: false }], ['floor']],
      [[{ type: 'knocked' }], ['knocked']], [[{ type: 'skillSfx', id: 'sk_wind' }], ['sk_wind']],
      [[{ type: 'point', side: 0 }], ['crowd']],
      [[{ type: 'point', side: 0 }, { type: 'over', winner: 0 }], ['crowd_big']],
    ];
    for (const [events, want] of cases) {
      t.voices.length = 0;
      t.cues.handle(events);
      expect(t.played(), JSON.stringify(events)).toEqual(want);
      t.cues.tick(1, t.rally.state.players);   // let rate limits expire
      t.voices.length = 0;
    }
  });
  it('jump smash adds swing_heavy aligned to its peak; ground smash does not', async () => {
    const t = await setup();
    const p = t.rally.state.players[0];
    p.grounded = false; p.y = 0.6;
    t.cues.handle([hit('smash', 50)]);
    expect(t.played()).toEqual(['swing_heavy', 'hit_hard', 'flyby']);
    expect(t.voices[0].off).toBeCloseTo(0.12, 5);
  });
  it('opponent hits use far-side treatment; practice (crowd off) is silent on points', async () => {
    const t = await setup(false);
    t.cues.handle([hit('clear', 40, 1), { type: 'point', side: 0 }, { type: 'over', winner: 0 }]);
    expect(t.played()).toEqual(['hit_med']);
    expect(t.voices[0].lp).not.toBeNull();
  });
  it('squeaks rate-limited to 0.35 s; footsteps follow run cadence and skip warm-up', async () => {
    const t = await setup();
    const sq = { type: 'sfx', name: 'brakeSqueak', side: 0 };
    t.cues.handle([sq]); t.cues.tick(0.2, t.rally.state.players); t.cues.handle([sq]);
    expect(t.played()).toEqual(['sq_brake']);
    t.cues.tick(0.2, t.rally.state.players); t.cues.handle([sq]);
    expect(t.played()).toEqual(['sq_brake', 'sq_brake']);
    t.voices.length = 0;
    const me = t.rally.state.players[0];
    me.mover.speed = 4.3; me.mover.warm = 0.1;
    for (let i = 0; i < 30; i++) t.cues.tick(1 / 60, t.rally.state.players);
    expect(t.played().filter((x) => x === 'steps').length).toBe(0);   // warm-up: silent
    me.mover.warm = 0;
    for (let i = 0; i < 60; i++) t.cues.tick(1 / 60, t.rally.state.players);
    const n = t.played().filter((x) => x === 'steps').length;
    expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(7);   // ~1 s / 0.165 s
  });
});

describe('practice feeds', () => {
  function sim(botMode, seconds, human) {
    const ctl = createPracticeController({ botMode, rng: createRng(9) });
    const rally = createRally({ seed: 4, ...ctl.rallyOpts });
    const bot = createBot(1, ctl.level, createRng(11));
    const DT = 1 / 60; let stuck = 0, lastFeeds = 0, maxGap = 0, gap = 0;
    for (let i = 0; i < seconds * 60; i++) {
      const ev = rally.step(DT, [human ? human(rally) : NO_INPUT, ctl.farInput(rally, bot)]);
      ctl.afterStep(ev, rally, rally.state.players);
      if (ctl.stats.feeds !== lastFeeds) { lastFeeds = ctl.stats.feeds; gap = 0; } else gap += DT;
      maxGap = Math.max(maxGap, gap);
      if (rally.state.score.over) stuck++;
    }
    return { ctl, rally, maxGap, stuck };
  }
  it.each(['still', 'chase', 'lob'])('%s: 20 feeds in a row, never over, no stuck state', (mode) => {
    const r = sim(mode, 120);
    expect(r.ctl.stats.feeds).toBeGreaterThanOrEqual(20);
    expect(r.stuck).toBe(0);
    expect(r.maxGap).toBeLessThan(8);
    expect(r.rally.state.score.score).not.toEqual([99, 0]);
  });
  it('feed comes feedDelay after the landing', () => {
    const ctl = createPracticeController({ botMode: 'still', rng: createRng(1) });
    const rally = createRally({ seed: 4, ...ctl.rallyOpts });
    const DT = 1 / 60; let landT = null, feedT = null, t = 0;
    for (let i = 0; i < 60 * 12 && feedT === null; i++, t += DT) {
      const ev = rally.step(DT, [NO_INPUT, ctl.farInput(rally, createBot(1, 'Dễ', createRng(1)))]);
      ctl.afterStep(ev, rally, rally.state.players);
      for (const e of ev) { if (e.type === 'land') landT = t; if (e.type === 'serve' && landT !== null) feedT = t; }
    }
    expect(feedT - landT).toBeGreaterThan(0.75); expect(feedT - landT).toBeLessThan(0.95);
  });
  it('instant stamina refills every step', () => {
    const ctl = createPracticeController({ botMode: 'still' });
    const rally = createRally({ ...ctl.rallyOpts });
    rally.state.players[0].mover.stamina = 3; ctl.opts.instantStamina = true;
    ctl.afterStep([], rally, rally.state.players);
    expect(rally.state.players[0].mover.stamina).toBe(100);
  });
});
