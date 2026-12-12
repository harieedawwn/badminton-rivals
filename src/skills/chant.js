// `Đầu xạ Chú pháp`: slow-mo + one random chevron direction; both players get a short real-time window to push
// the left stick that way. Failure → flattened in a glass pane. The window itself runs in the skills manager.
import { SKILLS } from '../config.js';
const C = SKILLS.chant;

export default {
  id: 'chant', tier: 'master', cost: C.cost, cooldown: C.cooldown,
  canActivate: (ctx) => ctx.opp.grounded && !ctx.chantOn(),
  onActivate(ctx) { ctx.startChant(); ctx.sfx('sk_slow'); },
};
