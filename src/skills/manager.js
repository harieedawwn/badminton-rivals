// Skill pipeline for one match: activation (cost / cooldown / canActivate), per-step ticking, Shot hooks for the
// rally, the `Đầu xạ Chú pháp` reflex window and the `Void Badminton` world. Pure (no three.js, no DOM).
// Effects on global time only through slowmo.request(kind). VFX/HUD read state; they never write it.
import { SKILLS, STAMINA, COURT, COURT_HALF_LEN, SHUTTLE } from '../config.js';
import { REGISTRY } from './registry.js';
import { createBot } from '../game/bot.js';
import { createRng } from '../game/rng.js';
import { NO_INPUT } from '../game/player.js';

const CH = SKILLS.chant, VD = SKILLS.void;
const BASE_MODS = { reach: 1, runSpeed: 1, scale: 1, racketScale: 1 };

// ids: [near, far] skill id or null. bots: [bool, bool] = side driven by the bot AI (skill use + chant reflex).
// remote: [bool, bool] = side simulated on another device (online). Its skill fires only through activate(i, true) at the
// shared scheduled time, it never requests slow-mo here, and its chant result arrives via reflexResult(). onReflex(i, pass)
// reports a local player's chant result (online sends it as ReflexResult).
const NO_SLOWMO = Object.freeze({ request: () => false, release() {}, active: null, scale: 1 });
export function createSkills({ rally, slowmo, ids = [null, null], bots = [false, true], botLevel = 'Trung bình', seed = 1, dev = false,
  remote = [false, false], onReflex = null }) {
  const st = rally.state, rng = createRng(seed * 13 + 5);
  const fxQ = [];                 // one-shot visual events for the VFX layer: flash, freeze, shatter
  let evQ = null;                 // game events of the current step (sfx)
  const slots = [0, 1].map((i) => newSlot(ids[i]));
  const chant = { on: false, by: -1, ang: 0, dir: [0, -1], t: 0, pass: [false, false], botAt: [Infinity, Infinity], nextAng: null, remote: [null, null], waitT: [0, 0] };
  const world = { voidOn: false, by: -1, t: 0, court: false, gravity: SHUTTLE.gravity };

  function newSlot(id) {
    return { id: id && REGISTRY[id] ? id : null, def: id ? REGISTRY[id] || null : null, cd: 0, activeT: 0, armed: false,
      data: {}, holdT: 0, frozenT: 0, meter: 0, botT: 0, uses: 0 };
  }
  const ctxs = [0, 1].map((side) => ({
    side, rally, slowmo, rng, isBot: bots[side], tmp: [0, 0, 0],
    get st() { return rally.state; }, get me() { return rally.state.players[side]; }, get opp() { return rally.state.players[1 - side]; },
    get slot() { return slots[side]; }, get active() { return slots[side].activeT > 0; },
    sfx(id) { const p = rally.state.players[side]; if (evQ) evQ.push({ type: 'skillSfx', id, side, x: p.x, z: p.z }); },
    fx(e) { fxQ.push(e); },
    makeBot(level, opts) { return createBot(side, level, createRng(seed * 97 + side), opts); },
    chantOn: () => chant.on, voidOn: () => world.voidOn,
    startChant: () => startChant(side), startVoid: () => startVoid(side), endVoid: () => endVoid(),
  }));

  // ---- cost / availability ----
  function staminaCost(def) { const c = def.cost || {}; return c.stamina ?? (c.staminaFrac ? c.staminaFrac * STAMINA.max : 0); }
  function canUse(i) {
    const s = slots[i], def = s.def, p = st.players[i];
    if (!def || st.phase === 'over' || p.frozen || s.holdT > 0) return false;
    if (s.activeT > 0 || s.armed) return !!def.toggle && s.activeT > 0;
    if (s.cd > 0) return false;
    if (def.cost && def.cost.meter && s.meter < def.cost.meter) return false;
    if (p.mover.stamina < staminaCost(def)) return false;
    return def.canActivate ? !!def.canActivate(ctxs[i]) : true;
  }
  // Returns true if the skill fired (invalid timing costs nothing).
  function activate(i, force = false) {
    const s = slots[i], def = s.def;
    if (!def || !(force ? st.phase !== 'over' : canUse(i))) return false;
    if (def.toggle && s.activeT > 0) { end(i); return true; }
    const p = st.players[i];
    p.mover.stamina = Math.max(0, p.mover.stamina - staminaCost(def));
    if (def.cost && def.cost.meter) s.meter = 0;
    s.cd = def.cooldown || 0; s.uses++; s.data = {};
    if (def.duration) s.activeT = def.duration;
    fxQ.push({ type: 'title', id: def.id, tier: def.tier, side: i });
    def.onActivate && def.onActivate(ctxs[i]);
    applyMods(i);
    return true;
  }
  function end(i) {
    const s = slots[i];
    if (s.activeT <= 0) return;
    s.activeT = 0;
    s.def.onEnd && s.def.onEnd(ctxs[i]);
    applyMods(i);
  }
  function applyMods(i) {
    const s = slots[i], p = st.players[i], m = (s.activeT > 0 && s.def.modifiers) || BASE_MODS;
    p.skillMods.reach = m.reach ?? 1; p.skillMods.runSpeed = m.runSpeed ?? 1;
  }

  // ---- `Đầu xạ Chú pháp` ----
  function startChant(by) {
    slowmo.request('chantActivate');
    chant.on = true; chant.by = by; chant.t = 0; chant.pass[0] = chant.pass[1] = false;
    chant.remote[0] = chant.remote[1] = null;
    chant.ang = chant.nextAng ?? Math.floor(rng.next() * 8) * Math.PI / 4;   // online: the event carries the angle
    chant.nextAng = null;
    chant.dir[0] = Math.sin(chant.ang); chant.dir[1] = -Math.cos(chant.ang);   // 0 = towards −Z (screen up)
    for (let i = 0; i < 2; i++) {
      const p = CH.botPass[botLevel] ?? 0.5;
      chant.botAt[i] = bots[i] && rng.next() < p ? CH.read + rng.range(0.12, CH.window * 0.9) : Infinity;
    }
  }
  function chantStep(rawInputs, realDt) {
    chant.t += realDt;
    const t0 = CH.read, t1 = CH.read + CH.window, cos = Math.cos(CH.coneDeg * Math.PI / 180);
    for (let i = 0; i < 2; i++) {
      if (chant.pass[i]) continue;
      if (remote[i]) continue;
      if (bots[i]) { if (chant.t >= chant.botAt[i]) chant.pass[i] = true; continue; }
      if (chant.t < t0) continue;
      const inp = rawInputs[i] || NO_INPUT, m = Math.hypot(inp.mx, inp.mz);
      if (m >= CH.minDefl && (inp.mx * chant.dir[0] + inp.mz * chant.dir[1]) / m >= cos) chant.pass[i] = true;
    }
    if (chant.t < t1) return;
    chant.on = false;                                           // slow-mo runs its own course
    for (let i = 0; i < 2; i++) {
      if (remote[i]) {                                          // missing result = success (window end + 1 s)
        if (chant.remote[i] === false) freeze(i);
        else if (chant.remote[i] === null) chant.waitT[i] = 1;
        continue;
      }
      if (!bots[i] && onReflex) onReflex(i, chant.pass[i]);
      if (!chant.pass[i]) freeze(i);
    }
  }
  function freeze(i) {
    const p = st.players[i];
    p.frozen = true; slots[i].frozenT = CH.freeze;
    fxQ.push({ type: 'freeze', side: i });
    ctxs[i].sfx('sk_freeze');
  }

  // ---- `Void Badminton` ----
  function startVoid(by) {
    world.voidOn = true; world.by = by; world.t = 0; world.court = true;
    world.gravity = SHUTTLE.gravity * VD.gravityMul;
    COURT.halfLen = VD.halfLen;                                  // physics bounds follow the square court
  }
  function endVoid() { world.voidOn = false; world.gravity = SHUTTLE.gravity; if (st.phase !== 'flight') restoreCourt(); }
  function restoreCourt() { if (!world.court) return; world.court = false; COURT.halfLen = COURT_HALF_LEN; }

  // ---- rally hooks (one per side; world effects apply to both) ----
  const hooks = [0, 1].map((i) => ({
    modifyIntent(intent) {
      if (world.voidOn) intent = { ...intent, gravity: world.gravity };
      const d = slots[i].def;
      return d && d.modifyIntent ? d.modifyIntent(intent, ctxs[i]) || intent : intent;
    },
    modifyShot(shot) {
      const d = slots[i].def;
      return d && d.modifyShot ? d.modifyShot(shot, ctxs[i]) || shot : shot;
    },
  }));

  // ---- per step ----
  // rawInputs: [near, far] as read. Returns the inputs the rally should use (robot / freeze / recovery applied).
  const outInputs = [null, null];
  function filterInputs(rawInputs, realDt, events) {
    evQ = events;
    if (chant.on) chantStep(rawInputs, realDt);
    for (let i = 0; i < 2; i++) {
      const s = slots[i], p = st.players[i];
      let inp = rawInputs[i] || NO_INPUT;
      if (chant.waitT[i] > 0) chant.waitT[i] = Math.max(0, chant.waitT[i] - realDt);
      if (remote[i]) { outInputs[i] = inp; continue; }
      if (inp.skill && s.def) activate(i);
      if (bots[i] && s.def) botThink(i, realDt);
      if (s.activeT > 0 && s.def.input && !bots[i] && !p.frozen) inp = s.def.input(ctxs[i]);
      if (p.frozen || s.holdT > 0) inp = NO_INPUT;
      outInputs[i] = inp;
    }
    return outInputs;
  }
  function botThink(i, realDt) {
    const s = slots[i];
    if (!canUse(i) || s.def.toggle && s.activeT > 0) return;
    if (s.def.cost && s.def.cost.meter) { activate(i); return; }
    const incoming = st.phase === 'flight' && st.lastHitter === 1 - i;
    if (s.def.botEveryStep) { if (incoming && rng.next() < 0.5) activate(i); return; }
    s.botT -= realDt;
    if (s.botT > 0) return;
    s.botT = SKILLS.bot.thinkEvery;
    if (incoming && rng.next() < SKILLS.bot.useChance) activate(i);
  }

  // After rally.step. dt = game dt, realDt = real dt. events = this step's rally events (mutated: sfx appended).
  function tick(dt, realDt, events) {
    evQ = events;
    for (const e of events) {
      if (e.type === 'hit' && e.actual === 'smash' && e.speed >= VD.smashSpeed) addMeter(e.side, VD.perSmash);
      else if (e.type === 'point') addMeter(e.side, VD.perPoint);
      else if (e.type === 'over') { for (let i = 0; i < 2; i++) if (slots[i].id === 'void') end(i); restoreCourt(); }
    }
    if (world.voidOn) world.t += dt;
    if (!world.voidOn && world.court && st.phase !== 'flight') restoreCourt();   // after the rally
    for (let i = 0; i < 2; i++) {
      const s = slots[i], p = st.players[i];
      if (!s.def) continue;
      if (dev) s.cd = 0;
      if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
      if (s.holdT > 0) s.holdT = Math.max(0, s.holdT - dt);
      if (s.frozenT > 0) {
        s.frozenT -= realDt;
        if (s.frozenT <= 0) { s.frozenT = 0; p.frozen = false; fxQ.push({ type: 'shatter', side: i }); ctxs[i].sfx('sk_shatter'); }
      }
      if ((s.activeT > 0 || s.armed) && s.def.onTick) s.def.onTick(ctxs[i], dt);
      if (s.activeT > 0) { s.activeT -= dt; if (s.activeT <= 0) { s.activeT = 0.000001; end(i); } }
    }
    evQ = null;
  }
  function addMeter(i, n) { const s = slots[i]; if (s.id === 'void' && !(s.activeT > 0)) s.meter = Math.min(VD.meterMax, s.meter + n); }

  return {
    slots, hooks, chant, world, fxQ, filterInputs, tick, activate, canUse, end,
    setSkill(i, id) { if (slots[i].id === id) return; end(i); slots[i] = newSlot(id); applyMods(i); },
    setDev(v) { dev = !!v; if (dev) for (const s of slots) if (s.def && s.def.cost && s.def.cost.meter) s.meter = VD.meterMax; },
    setSlowmo(s) { slowmo = s; for (const c of ctxs) c.slowmo = remote[c.side] ? NO_SLOWMO : s; },
    setChantAngle(a) { chant.nextAng = a; },
    // Online: the remote player's chant result. A fail that arrives within 1 s of the window end still freezes.
    reflexResult(i, pass) {
      if (chant.on) { chant.remote[i] = !!pass; return; }
      if (!pass && chant.waitT[i] > 0) { chant.waitT[i] = 0; freeze(i); }
    },
    fillMeter(i) { slots[i].meter = VD.meterMax; },
    // compact state for the skill button (HUD updates only when this changes)
    ui(i) {
      const s = slots[i], def = s.def;
      if (!def) return null;
      const meter = def.cost && def.cost.meter ? s.meter / def.cost.meter : null;
      return { id: s.id, ready: canUse(i), active: s.activeT > 0 || s.armed, cd: def.cooldown ? s.cd / def.cooldown : 0, meter, cost: Math.round(staminaCost(def)) };
    },
    dispose() { restoreCourt(); },
  };
}
