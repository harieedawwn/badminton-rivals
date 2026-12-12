import { S, T } from '../../strings.js';
import * as I from '../icons.js';
import { shell, h, esc } from './kit.js';

export function menu({ progress, go, actions }) {
  const { el, body } = shell('');
  el.querySelector('.bar h2').replaceWith(h('div', 'grow'));
  const g = h('button', 'ibtn', I.gear()); g.setAttribute('aria-label', S.menu.settings); g.onclick = () => go('settings');
  el.querySelector('.bar').appendChild(g);
  body.style.justifyContent = 'center';
  body.appendChild(h('div', '', `<div style="font-size:34px;font-weight:700;line-height:1.1;text-align:center;overflow-wrap:anywhere">${esc(S.title)}</div>
    <div style="text-align:center;opacity:.7;margin:6px 0 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${T.menuHint} <b>${esc(progress.raw.name)}</b></div>`));
  const tile = (label, icon, fn, cls = '') => {
    const b = h('button', `tile ${cls}`, `<span class="pic">${icon}</span><span class="lbl">${esc(label)}</span>`); b.onclick = fn; return b;
  };
  body.append(
    tile(S.menu.online, I.online(), () => actions.online && actions.online(), 'hero'),
    tile(S.menu.bot, I.bot(), () => go('botSetup')),
    tile(S.menu.practice, I.practice(), () => actions.practice && actions.practice()),
  );
  const row = h('div', 'tiles2');
  row.append(tile(S.menu.upgrade, I.upgrade(), () => go('upgrade')), tile(S.menu.skills, I.skills(), () => go('skills')), tile(S.menu.locker, I.locker(), () => go('locker')));
  body.appendChild(row);
  return el;
}
