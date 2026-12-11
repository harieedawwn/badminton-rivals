// Tập luyện: endless feeds, no score. The bot (far side) feeds a serve RALLY.feedDelay after each landing,
// then behaves per `opts.botMode`. Implemented as a controller plugged into createGame.
import { RALLY, PRACTICE, STAMINA, BOT } from '../config.js';
import { NO_INPUT } from '../game/player.js';

export function createPracticeController({ botMode = 'still', seed = 1, rng } = {}) {
  const opts = { botMode, instantStamina: false, instantCooldown: false, skill: null };
  const serveDelay = RALLY.feedDelay - PRACTICE.restartAfter;   // landing → rest → restart → this → feed = feedDelay
  const stats = { feeds: 0, landed: 0 };
  const pick = rng || { next: () => 0.5, range: (a, b) => (a + b) / 2 };
  const hidden = new Set(['switchServe', 'setPoint', 'matchPoint']);

  return {
    opts, stats, rallyOpts: { firstServer: 1, serveDelay }, level: PRACTICE.chaseLevel in BOT.levels ? PRACTICE.chaseLevel : 'Dễ',
    keep: (e) => !(e.type === 'callout' && hidden.has(e.key)),
    // Far-side intent. In the serve phase the feeder serves; in flight the bot mode decides.
    farInput(rally, bot) {
      const st = rally.state;
      if (st.phase === 'serve') {
        if (st.score.server === 1 && st.phaseT >= serveDelay + 0.03) {
          const lob = opts.botMode === 'lob' || pick.next() < 0.6;
          return { ...NO_INPUT, swing: lob ? { x: pick.range(-0.5, 0.5), y: 1 } : { x: 0, y: -0.15 } };
        }
        return NO_INPUT;
      }
      return opts.botMode === 'chase' ? bot.think(rally) : NO_INPUT;
    },
    afterStep(events, rally, players) {
      const st = rally.state;
      for (const e of events) {
        if (e.type === 'serve') stats.feeds++;
        else if (e.type === 'land') stats.landed++;
      }
      if (opts.instantStamina) players[0].mover.stamina = STAMINA.max;
      // no score: after the shuttle rests, re-arm the feed (resets the score to 0:0, bot serving)
      if (st.phase === 'point' && st.phaseT >= PRACTICE.restartAfter) rally.restart(99);
    },
  };
}
