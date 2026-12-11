// The only surface plugins may touch (e.g. src/plugins/devMode.js). Core works with none registered.
const settingsItems = [], overrides = [], listeners = new Set();
export function registerSettingsItem(item) { settingsItems.push(item); emit(); }   // {id, label, get(), set(v)} toggle
export function registerProgressOverride(fn) { overrides.push(fn); emit(); }       // fn(effective) -> effective
export const getSettingsItems = () => settingsItems.slice();
export const applyOverrides = (eff) => overrides.reduce((e, fn) => fn(e) || e, eff);
export function onHooksChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() { for (const l of listeners) l(); }
