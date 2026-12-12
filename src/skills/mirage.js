// `Ảo ảnh`: preview hidden; pull down = smash animation but a dead net drop; pull up = soft drop animation
// but a fast flat attack clear. Visual ≠ actual; only the Shot decides the trajectory.
import { SKILLS, SHOTS, SWING, COURT, COURT_HALF_LEN } from '../config.js';
import { retarget } from './solve.js';
import { trajectory } from '../physics/shuttle.js';
const C = SKILLS.mirage;

export default {
  id: 'mirage', tier: 'master', cost: C.cost, cooldown: C.cooldown, duration: C.duration,
  onActivate(ctx) { ctx.sfx('sk_illusion'); },
  modifyIntent(intent, ctx) { if (ctx.active) ctx.slot.data.sy = intent.swingY ?? 0; return intent; },
  modifyShot(shot, ctx) {
    if (!ctx.active || shot.type === 'serve') return shot;
    const sy = ctx.slot.data.sy, flags = { ...shot.flags, hidePreview: true, illusion: true };
    const k = COURT.halfLen / COURT_HALF_LEN, x = trajectory(shot).land[0];
    if (sy < -SWING.deadZone) {
      if (!ctx.me.grounded) ctx.slowmo.request('apexSmash', C.apexSlow);
      return retarget(shot, x, C.dropDepth, SHOTS.drop.elev, SHOTS.drop.speedCap, { type: 'drop', visualAnimation: 'smash', flags });
    }
    if (sy > SWING.deadZone && shot.type === 'clear') {
      return retarget(shot, x, C.clearDepth * k, C.clearElev, C.clearCap, { type: 'clear', visualAnimation: 'drop', flags });
    }
    return { ...shot, flags };
  },
};
