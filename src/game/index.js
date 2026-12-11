// Match wiring: input → rally (fixed step, slow-mo scaled) → view + HUD. Human = near (side 0), bot = far.
import { MATCH } from '../config.js';
import { createRally } from './rally.js';
import { createBot } from './bot.js';
import { createView } from './view.js';
import { createSlowmo } from './slowmo.js';
import { createRng } from './rng.js';
import { createTouchInput } from '../input/touch.js';
import { createHud } from '../ui/hud/hud.js';

export function createGame({ stage, ui, level = 'Dễ', winPoints = MATCH.winPoints, seed = (Date.now() & 0xffff) || 1, noSkill = false, fast = 1 }) {
  const rally = createRally({ winPoints, seed });
  const bot = createBot(1, level, createRng(seed * 31 + 7));
  const view = createView(stage.scene, rally);
  const slowmo = createSlowmo();
  const input = createTouchInput(ui, { showSkill: !noSkill });
  const hud = createHud(ui, { onReplay: () => rally.restart(winPoints) });
  const log = [];          // recent events (test hook / later audio)
  let mpRequested = false;

  function onEvents(ev) {
    for (const e of ev) {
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
      onEvents(rally.step(dt, [human, bot.think(rally)]));
    }
    hud.score(rally.state.score.score, rally.state.score.server);
    view.sync(realDt * fast);
  }

  const api = {
    beforeStep: null,
    rally, bot, input, hud, slowmo, update, log,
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
