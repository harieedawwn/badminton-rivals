// `Void Badminton`: own meter; hard cut to a black void, the court becomes a 6.1 × 6.1 square, gravity × 1.6,
// the activator grows (× 1.45 body + racket, reach × 1.45, run × 1.2). World state lives in the manager.
import { SKILLS } from '../config.js';
const C = SKILLS.void;

export default {
  id: 'void', tier: 'legendary', cost: { meter: C.meterMax }, cooldown: 0, duration: C.duration,
  modifiers: { reach: C.reach, runSpeed: C.runSpeed, scale: C.scale },
  canActivate: (ctx) => !ctx.voidOn(),
  onActivate(ctx) { ctx.startVoid(); ctx.sfx('sk_void'); },
  onEnd(ctx) { ctx.endVoid(); },
};
