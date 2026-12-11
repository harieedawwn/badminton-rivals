// Xu economy + unlocks over the save. getEffective() = save run through plugin overrides (never written back).
import { PROGRESS } from '../config.js';
import { load, save } from './save.js';
import { applyOverrides, emit } from './hooks.js';
import { SKILLS, STATS } from './catalog.js';

export const statCost = (lv) => Math.round(PROGRESS.statBase * Math.pow(PROGRESS.statGrowth, lv));
export const skillPrice = (id) => { const s = SKILLS.find((k) => k.id === id); return !s || s.starter ? 0 : PROGRESS.skillCost[s.tier]; };
export const validName = (n) => { const t = String(n || '').trim().replace(/\s+/g, ' '); return t.length >= PROGRESS.nameMin && t.length <= PROGRESS.nameMax ? t : null; };
export function earnXu({ won, pointsWon = 0, level = 'Trung bình', practice = false }) {
  if (practice) return 0;
  const m = PROGRESS.earn.botMul[level] ?? 1;
  return Math.round(((won ? PROGRESS.earn.win : PROGRESS.earn.loss) + PROGRESS.earn.perPoint * pointsWon) * m);
}

export function createProgress(storage) {
  let st = load(storage);
  const commit = () => { save(st, storage); emit(); };
  const eff = () => applyOverrides(JSON.parse(JSON.stringify(st)));
  const api = {
    get raw() { return st; },
    getEffective: eff,
    hasName: () => !!st.name,
    setName(n) { const v = validName(n); if (!v) return false; st.name = v; commit(); return true; },
    setSetting(k, v) { st.settings[k] = v; commit(); },
    award(r) { const x = earnXu(r); st.xu += x; commit(); return x; },
    // Purchases always use the real save; overrides only affect what is shown/usable.
    buyStat(k) {
      const lv = st.stats[k]; if (lv >= PROGRESS.statMax) return false;
      const c = statCost(lv); if (st.xu < c) return false;
      st.xu -= c; st.stats[k] = lv + 1; commit(); return true;
    },
    buyLook(i) {
      if (st.looks.includes(i)) return false; const c = PROGRESS.lookCost[i];
      if (c == null || st.xu < c) return false; st.xu -= c; st.looks.push(i); commit(); return true;
    },
    buySkill(id) {
      if (st.skills.includes(id)) return false; const c = skillPrice(id);
      if (st.xu < c) return false; st.xu -= c; st.skills.push(id); commit(); return true;
    },
    selectLook(i) { if (!eff().looks.includes(i)) return false; st.look = i; commit(); return true; },
    selectSkill(id) { if (id !== null && !eff().skills.includes(id)) return false; st.skill = id; commit(); return true; },
  };
  return api;
}
export { STATS };
