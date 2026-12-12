// `Vợt khổng lồ`: racket head × 2.4, reach × 1.9 for a few seconds.
import { SKILLS } from '../config.js';
const C = SKILLS.giant;

export default {
  id: 'giant', tier: 'rare', cost: C.cost, cooldown: C.cooldown, duration: C.duration,
  modifiers: { reach: C.reach, racketScale: C.racketScale },
  onActivate(ctx) { ctx.sfx('sk_giant'); },
};
