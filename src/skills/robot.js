// `Robot`: white/grey look; the `Trung bình` bot AI (safe-biased) drives the player. Press again to end early.
import { SKILLS } from '../config.js';
const C = SKILLS.robot;

export default {
  id: 'robot', tier: 'normal', cost: C.cost, cooldown: C.cooldown, duration: C.duration, toggle: true,
  onActivate(ctx) { ctx.slot.data.bot = ctx.makeBot(C.level, { smashRateMul: C.smashRateMul }); ctx.sfx('sk_robot'); },
  // replaces the human's intent while active (never for a bot-controlled side)
  input(ctx) { return ctx.slot.data.bot.think(ctx.rally); },
  onEnd(ctx) { if (!ctx.isBot) { ctx.me.mods.runSpeed = 1; ctx.me.aimErr = 0; } ctx.slot.data.bot = null; },
};
