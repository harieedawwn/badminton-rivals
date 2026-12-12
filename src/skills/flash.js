// `Flash`: teleport to an unreachable descending shuttle and auto-return it (drive, × 1.15). The only fire counter.
import { SKILLS, MOVE, CONTROL, COURT, RALLY } from '../config.js';
import { scaled } from './solve.js';
const C = SKILLS.flash;

export function flashValid(ctx) {
  const { st, me, rally } = ctx;
  if (st.phase !== 'flight' || st.lastHitter !== 1 - ctx.side || !st.traj || st.traj.hitNet) return false;
  const left = st.traj.tLand - st.t, y = st.shuttle[1];
  if (left <= 0 || y < C.minH || y > C.maxH) return false;
  const ahead = rally.sampleAhead(1 / 120, ctx.tmp);
  if (!ahead || ahead[1] >= y) return false;                                    // must be descending
  if (me.side === 0 ? st.shuttle[2] <= 0.05 : st.shuttle[2] >= -0.05) return false;   // on my half
  const run = MOVE.run * (me.mods.runSpeed ?? 1) * (me.skillMods.runSpeed ?? 1);
  const dist = Math.hypot(me.x - st.traj.land[0], me.z - st.traj.land[1]);
  return left < dist / run;                                                     // can't get there by running
}

export default {
  id: 'flash', tier: 'rare', cost: C.cost, cooldown: C.cooldown, botEveryStep: true,
  canActivate: flashValid,
  onActivate(ctx) {
    const { me, st, opp } = ctx, dz = me.side === 0 ? -1 : 1, from = [me.x, me.z];
    const lim = COURT.halfWidth + RALLY.bounds.xPad;
    me.x = Math.max(-lim, Math.min(lim, st.shuttle[0]));
    me.z = st.shuttle[2] - CONTROL.forwardOffset * dz;
    me.mover.speed = 0; me.mover.vx = 0; me.mover.vz = 0;
    ctx.fx({ type: 'flash', side: ctx.side, from, to: [me.x, me.z] });
    ctx.sfx('sk_flash');
    ctx.slot.data.ret = true;
    // aim away from the opponent (local x: right = +x for the near player)
    const mirror = me.side === 0 ? 1 : -1, ax = -(Math.sign(opp.x) || 1) * 0.6 * mirror;
    ctx.rally.forceHit(ctx.side, { x: ax, y: -0.5 });
    ctx.slot.holdT = C.recover;
  },
  modifyShot(shot, ctx) {
    if (!ctx.slot.data.ret) return shot;
    ctx.slot.data.ret = false;
    return scaled(shot, C.speedMul, { flags: { hidePreview: false, unblockableByNormalHit: false, fire: false, flash: true } });
  },
};
