// Match wiring: input → rally (fixed step, slow-mo scaled) → view + HUD. Human = near (side 0), bot = far.
import { MATCH } from '../config.js';
import { createRally } from './rally.js';
import { createBot } from './bot.js';
import { createView } from './view.js';
import { createSlowmo } from './slowmo.js';
import { createRng } from './rng.js';
import { createTouchInput } from '../input/touch.js';
import { createHud } from '../ui/hud/hud.js';
import { createCues } from '../audio/cues.js';
import { createSkills } from '../skills/manager.js';
import { SKILL_LIST } from '../skills/registry.js';
import { createVfx } from '../render/vfx/index.js';

// Bot random skill: Normal + Rare only (never Master / Legendary).
export function pickBotSkill(seed) {
  const pool = SKILL_LIST.filter((s) => s.tier === 'normal' || s.tier === 'rare');
  return pool[Math.floor(createRng(seed * 7 + 3).next() * pool.length)].id;
}
// skill: the player's skill id (null = none). botSkill: undefined = random Normal/Rare (seeded), null = none.
export function createGame({ stage, ui, level = 'Dễ', winPoints = MATCH.winPoints, seed = (Date.now() & 0xffff) || 1, noSkill = false, fast = 1, sfx = null, controller = null,
  skill = 'wind', botSkill, particles = 1, net = null, names, firstServer = 0 }) {
  // net (src/net/session.js, online): far side = the other device. It supplies rallyOpts, the remote skill id, a wrapped
  // near input (skill press scheduled), beforeStep (apply incoming events + remote avatar) and afterStep (send).
  // controller (Tập luyện) overrides the far-side intent, rally options and post-step bookkeeping; absent = normal bot match
  // `Không sử dụng skill`: skills are never instantiated, no button / cooldown / meter
  const useSkills = !noSkill;
  const hooks = [{}, {}];
  const rally = createRally({ winPoints, seed, hooks, firstServer, ...(controller ? controller.rallyOpts : null), ...(net ? net.rallyOpts : null) });
  if (net) botSkill = net.remoteSkill;
  if (botSkill === undefined) botSkill = pickBotSkill(seed);
  const skills = useSkills ? createSkills({ rally, slowmo: null, ids: [controller ? controller.opts.skill : skill, controller ? null : botSkill], bots: [false, !net], botLevel: level, seed,
    remote: [false, !!net], onReflex: net ? net.onReflex : null }) : null;
  const bot = createBot(1, controller ? controller.level : level, createRng(seed * 31 + 7));
  const cues = sfx ? createCues(sfx, { rally, crowd: !controller }) : null;
  const view = createView(stage.scene, rally);
  const slowmo = createSlowmo();
  if (skills) { skills.setSlowmo(slowmo); hooks[0] = skills.hooks[0]; hooks[1] = skills.hooks[1]; }
  const vfx = createVfx(stage, { chars: view.chars, rally, skills, particles, ui });
  const input = createTouchInput(ui, { showSkill: useSkills });
  const hud = createHud(ui, { names, onReplay: () => { if (sfx) sfx.play('ui_tap'); if (net) net.onLeave(); else rally.restart(winPoints); } });
  if (controller) hud.el.querySelector('.score').style.display = 'none';   // practice: no score
  const log = [];          // recent events (test hook / later audio)
  let mpRequested = false;

  function onEvents(ev) {
    if (cues) cues.handle(ev);
    for (const e of ev) {
      if (controller && !controller.keep(e)) continue;
      if (e.type === 'knocked') vfx.knocked(e.side);
      if (e.type === 'callout') hud.callout(e.key, e.delay);
      else if (e.type === 'over') hud.result(e.winner === 0, rally.state.score.score);
      else if (e.type === 'serve') mpRequested = false;
      if (e.type !== 'sfx') { log.push(e); if (log.length > 64) log.shift(); }
    }
  }

  function update(realDt) {
    for (let k = 0; k < fast; k++) {
      const st = rally.state;
      // matchPoint slow-mo: the last moment before the match-ending landing (only allowed case here)
      if (!mpRequested && st.phase === 'flight' && st.traj && st.shuttle[1] < 0.3 && st.traj.tLand - st.t < 0.12 && rally.endsMatch()) {
        mpRequested = slowmo.request('matchPoint');
      }
      const dt = slowmo.step(realDt);
      if (api.beforeStep) api.beforeStep(api);   // test hook: scripted stick intents via input.inject
      let ev, human = input.read(), far;
      if (net) {
        ev = net.beforeStep(api);
        human = net.nearInput(human, api); far = null;
      } else far = controller ? controller.farInput(rally, bot) : bot.think(rally);
      if (skills) {
        if (controller) { skills.setSkill(0, controller.opts.skill); skills.setDev(controller.opts.instantCooldown); }
        const pre = ev || [];
        const inputs = skills.filterInputs([human, far], realDt, pre);
        ev = rally.step(dt, inputs);
        for (const e of pre) ev.push(e);
        skills.tick(dt, realDt, ev);
      } else { const pre = ev; ev = rally.step(dt, [human, far]); if (pre) for (const e of pre) ev.push(e); }
      if (net) net.afterStep(ev, api, dt);
      onEvents(ev);
      if (cues) cues.tick(dt, rally.state.players);
      if (controller) controller.afterStep(ev, rally, rally.state.players);
    }
    hud.score(rally.state.score.score, rally.state.score.server);
    if (skills) input.setSkill(skills.ui(0));
    view.sync(realDt * fast);
    vfx.sync(realDt * fast);
  }

  const api = {
    beforeStep: null,
    rally, bot, input, hud, slowmo, update, log, cues, controller, skills, vfx,
    dispose() { if (skills) skills.dispose(); vfx.dispose(); if (net) { hud.dispose(); input.dispose(); } },
    state: () => {
      const s = rally.state, me = s.players[0];
      return {
        phase: s.phase, score: [...s.score.score], server: s.score.server, over: s.score.over, rallies: s.rallyCount, hits: s.hits,
        lastHitter: s.lastHitter, t: s.t, tLand: s.traj ? s.traj.tLand : 0, land: s.traj ? [...s.traj.land] : null,
        shuttle: [...s.shuttle], me: { x: me.x, z: me.z, y: me.y, swingT: me.swingT, lockT: me.lockT, stamina: me.mover.stamina },
        hc: rally.hitCenter(0, [0, 0, 0]), slowmo: slowmo.active,
        skills: skills ? [skills.ui(0), skills.ui(1)] : null, frozen: [s.players[0].frozen, s.players[1].frozen],
        chant: skills ? skills.chant.on : false, voidOn: skills ? skills.world.voidOn : false, court: skills ? skills.world.court : false,
      };
    },
  };
  return api;
}
