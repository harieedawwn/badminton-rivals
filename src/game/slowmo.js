// The ONLY source of game time-scaling (docs/spec/skills.md "Slow-motion"). Three kinds, nothing else.
import { SLOWMO } from '../config.js';

export const SLOWMO_KINDS = Object.freeze(['apexSmash', 'chantActivate', 'matchPoint']);

export function createSlowmo() {
  let kind = null, left = 0, scale = 1;
  return {
    // Returns false (and changes nothing) for any kind outside the allowed list.
    request(k, durOverride) {
      if (!SLOWMO_KINDS.includes(k)) return false;
      kind = k; scale = SLOWMO[k].scale; left = durOverride ?? SLOWMO[k].dur;
      return true;
    },
    release(k) { if (!k || k === kind) { kind = null; left = 0; scale = 1; } },
    // Advance by REAL dt; returns the game dt to use this step.
    step(realDt) {
      if (!kind) return realDt;
      const gdt = realDt * scale;
      left -= realDt;                       // durations are real time
      if (left <= 0) { kind = null; scale = 1; }
      return gdt;
    },
    get active() { return kind; },
    get scale() { return scale; },
  };
}
