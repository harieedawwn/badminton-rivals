// The ONLY source of game time-scaling (docs/spec/skills.md "Slow-motion"). Three kinds, nothing else.
// In dev builds (and tests) a request outside the list throws; in production it is ignored (returns false).
import { SLOWMO } from '../config.js';

export const SLOWMO_KINDS = Object.freeze(['apexSmash', 'chantActivate', 'matchPoint']);
const DEV = !!(import.meta.env && import.meta.env.DEV);

export function createSlowmo({ strict = DEV } = {}) {
  let kind = null, left = 0, scale = 1;
  return {
    // durOverride is in REAL seconds. `chantActivate` is specified in game time, so it is converted here.
    request(k, durOverride) {
      if (!SLOWMO_KINDS.includes(k)) {
        if (strict) throw new Error(`slowmo: '${k}' is not an allowed slow-motion kind`);
        return false;
      }
      kind = k; scale = SLOWMO[k].scale;
      left = durOverride ?? (k === 'chantActivate' ? SLOWMO[k].dur / scale : SLOWMO[k].dur);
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
