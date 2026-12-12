// `Cầu lửa`: 0.5 s racket-on-fire tell, then the next shot is × 1.6, hidden preview, unblockable by a normal hit.
import { SKILLS } from '../config.js';
import { faster } from './solve.js';
const C = SKILLS.fire;

export default {
  id: 'fire', tier: 'master', cost: C.cost, cooldown: C.cooldown, armed: true,
  onActivate(ctx) { ctx.slot.armed = true; ctx.slot.data.tell = C.tell; ctx.slot.data.apex = false; ctx.sfx('sk_fire'); },
  onTick(ctx, dt) {
    const d = ctx.slot.data, me = ctx.me;
    if (!ctx.slot.armed) return;
    if (d.tell > 0) d.tell -= dt;
    // slow-mo at the jump apex (released the instant the shuttle leaves the racket)
    if (me.grounded) d.apex = false;
    else if (!d.apex && me.vy <= 0) { d.apex = true; ctx.slowmo.request('apexSmash'); }
  },
  modifyShot(shot, ctx) {
    const d = ctx.slot.data;
    if (!ctx.slot.armed || d.tell > 0 || shot.type === 'serve') return shot;
    ctx.slot.armed = false;
    ctx.slowmo.release('apexSmash');
    ctx.sfx('sk_fireshot');
    return faster(shot, C.speedMul, { flags: { ...shot.flags, hidePreview: true, unblockableByNormalHit: true, fire: true } });
  },
};
