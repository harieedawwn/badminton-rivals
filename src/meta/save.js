// localStorage `br.save.v1` — versioned, try/catch with in-memory fallback.
export const KEY = 'br.save.v1', VERSION = 1;
export const defaults = () => ({
  v: VERSION, name: '', xu: 0,
  stats: { power: 0, speed: 0, stamina: 0, wrist: 0 },
  looks: [0], skills: ['wind'], look: 0, skill: 'wind',
  settings: { volume: 0.8, saver: false, layout: {} },
});
// migrations[n] upgrades a save of version n to n+1.
export const migrations = {};
export function migrate(raw) {
  let s = raw && typeof raw === 'object' ? raw : {};
  let v = Number.isInteger(s.v) ? s.v : 0;
  while (v < VERSION) { s = (migrations[v] ? migrations[v](s) : s); v++; }
  const d = defaults();
  const out = { ...d, ...s, v: VERSION, stats: { ...d.stats, ...s.stats }, settings: { ...d.settings, ...s.settings } };
  out.xu = Math.max(0, Math.floor(+out.xu || 0));
  out.looks = Array.isArray(out.looks) && out.looks.length ? [...new Set(out.looks)] : [0];
  out.skills = Array.isArray(out.skills) && out.skills.length ? [...new Set(out.skills)] : ['wind'];
  if (!out.looks.includes(out.look)) out.look = out.looks[0];
  if (!out.skills.includes(out.skill) && out.skill !== null) out.skill = out.skills[0];
  out.name = typeof out.name === 'string' ? out.name : '';
  return out;
}
let mem = null;
export function load(storage = globalThis.localStorage) {
  try { const t = storage.getItem(KEY); return t ? migrate(JSON.parse(t)) : defaults(); } catch { return mem ? migrate(mem) : defaults(); }
}
export function save(state, storage = globalThis.localStorage) {
  mem = JSON.parse(JSON.stringify(state));
  try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
