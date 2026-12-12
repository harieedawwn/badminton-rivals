// Screen router over #ui. actions: { bot(opts), practice(), online() } are wired by main.js.
import { injectCss } from './kit.js';
import { nameEntry } from './nameEntry.js';
import { menu } from './menu.js';
import { upgrade } from './upgrade.js';
import { skills } from './skills.js';
import { locker } from './locker.js';
import { botSetup } from './botSetup.js';
import { settings } from './settings.js';
import { online } from './online.js';

const SCREENS = { nameEntry, menu, upgrade, skills, locker, botSetup, settings, online };

export function createScreens({ ui, progress, actions = {} }) {
  injectCss();
  let cur = null, curName = null;
  const ctx = { progress, actions, go };
  function go(name) {
    if (cur) cur.remove();
    curName = name; cur = SCREENS[name](ctx); ui.appendChild(cur);
  }
  return {
    go, name: () => curName,
    start: () => go(progress.hasName() ? 'menu' : 'nameEntry'),
    hide() { if (cur) { cur.remove(); cur = null; curName = null; } },
  };
}
