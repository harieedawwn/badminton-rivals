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

export function createGame({ stage, ui, level = 'Dễ', winPoints = MATCH.winPoints, seed = (Date.now() & 0xffff) || 1, noSkill = false, fast = 1, sfx = null, controller = null }) {
  // controller (Tập luyện) overrides the far-side intent, rally options and post-step bookkeeping; absent = normal bot match
  const rally = createRally({ winPoints, seed, ...(controller ? controller.rallyOpts : null) });
  const bot = createBot(1, controller ? controller.level : level, createRng(seed * 31 + 7));
  const cues = sfx ? createCues(sfx, { rally, crowd: !controller }) : null;
  const view = createView(stage.scene, rally);
  const slowmo = createSlowmo();
  const input = createTouchInput(ui, { showSkill: !noSkill });
  const hud = createHud(ui, { onReplay: () => { if (sfx) sfx.play('ui_tap'); rally.restart(winPoints); } });
  if (controller) hud.el.querySelector('.score').style.display = 'none';   // practice: no score
  const log = [];          // recent events (test hook / later audio)
  let mpRequested = false;

  function onEvents(ev) {
    if (cues) cues.handle(ev);
    for (const e of ev) {
      if (controller && !controller.keep(e)) continue;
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
      const human = input.read();
      const far = controller ? controller.farInput(rally, bot) : bot.think(rally);
      const ev = rally.step(dt, [human, far]);
      onEvents(ev);
      if (cues) cues.tick(dt, rally.state.players);
      if (controller) controller.afterStep(ev, rally, rally.state.players);
    }
    hud.score(rally.state.score.score, rally.state.score.server);
    view.sync(realDt * fast);
  }

  const api = {
    beforeStep: null,
    rally, bot, input, hud, slowmo, update, log, cues, controller,
    state: () => {
      const s = rally.state, me = s.players[0];
      return {
        phase: s.phase, score: [...s.score.score], server: s.score.server, over: s.score.over, rallies: s.rallyCount, hits: s.hits,
        lastHitter: s.lastHitter, t: s.t, tLand: s.traj ? s.traj.tLand : 0, land: s.traj ? [...s.traj.land] : null,
        shuttle: [...s.shuttle], me: { x: me.x, z: me.z, y: me.y, swingT: me.swingT, lockT: me.lockT, stamina: me.mover.stamina },
        hc: rally.hitCenter(0, [0, 0, 0]),
      };
    },
  };
  return api;
}
