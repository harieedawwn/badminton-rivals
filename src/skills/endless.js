// `Vô hạn thể lực`: no stamina use; run × 1.15, power × 1.12; jump unchanged.
import { SKILLS } from '../config.js';
const C = SKILLS.endless;

export default {
  id: 'endless', tier: 'rare', cost: C.cost, cooldown: C.cooldown, duration: C.duration,
  modifiers: { runSpeed: C.runSpeed },
  onActivate(ctx) { ctx.slot.data.s = ctx.me.mover.stamina; ctx.sfx('sk_stamina'); },
  onTick(ctx) {
    const m = ctx.me.mover;
    if (m.stamina < ctx.slot.data.s) m.stamina = ctx.slot.data.s; else ctx.slot.data.s = m.stamina;
  },
  modifyIntent(intent, ctx) {
    if (!ctx.active || intent.kind === 'smash') return intent;
    return { ...intent, power: Math.min(1, intent.power * C.power) };
  },
  modifyShot(shot, ctx) {
    if (!ctx.active || shot.type !== 'smash') return shot;
    return { ...shot, v0: shot.v0.map((v) => v * C.power) };
  },
};
