// `Tên lửa gió` (starter): next shot auto-tuned, heavier after the apex → drops a beat early. 3D wind trail.
import { SKILLS } from '../config.js';
const C = SKILLS.wind;

export default {
  id: 'wind', tier: 'normal', cost: C.cost, cooldown: C.cooldown, armed: true,
  onActivate(ctx) { ctx.slot.armed = true; ctx.sfx('sk_wind'); },
  modifyIntent(intent, ctx) {
    if (!ctx.slot.armed) return intent;
    if (intent.kind === 'clear') return { ...intent, power: C.clearPower, q: 1, aimErr: 0 };
    if (intent.kind === 'drive') return { ...intent, power: Math.max(intent.power, C.drivePower), q: 1, aimErr: 0 };
    return { ...intent, q: 1, aimErr: 0 };
  },
  modifyShot(shot, ctx) {
    if (!ctx.slot.armed) return shot;
    ctx.slot.armed = false; ctx.sfx('sk_windshot');
    return { ...shot, gravityAfterApexMul: C.afterApexGravityMul, flags: { ...shot.flags, wind: true } };
  },
};
