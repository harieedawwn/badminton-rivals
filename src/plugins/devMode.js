// Dev Mode plugin: delete this file to remove it entirely. Overrides are never written to the real save.
import { registerSettingsItem, registerProgressOverride, emit } from '../meta/hooks.js';
import { S } from '../strings.js';

const KEY = 'br.dev';
let on = false;
try { on = globalThis.localStorage.getItem(KEY) === '1'; } catch { /* memory only */ }

registerSettingsItem({
  id: 'dev', label: S.settings.devMode,
  get: () => on,
  set: (v) => { on = !!v; try { globalThis.localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ } emit(); },
});
registerProgressOverride((e) => on ? {
  ...e, xu: 999999, stats: { power: 10, speed: 10, stamina: 10, wrist: 10 },
  looks: [0, 1, 2, 3, 4, 5], skills: ['wind', 'robot', 'flash', 'giant', 'endless', 'fire', 'mirage', 'chant', 'void'], dev: true,
} : e);
