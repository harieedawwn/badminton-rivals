import { S, T } from '../../strings.js';
import { gear } from '../icons.js';
import { shell, h, esc } from './kit.js';

export function menu({ progress, go, actions }) {
  const { el, body } = shell('');
  el.querySelector('.bar h2').replaceWith(h('div', 'grow'));
  const g = h('button', 'ibtn', gear()); g.setAttribute('aria-label', S.menu.settings); g.onclick = () => go('settings');
  el.querySelector('.bar').appendChild(g);
  body.style.justifyContent = 'center';
  const title = h('div', '', `<div style="font-size:34px;font-weight:700;line-height:1.1;text-align:center;overflow-wrap:anywhere">${esc(S.title)}</div>
    <div style="text-align:center;opacity:.7;margin-top:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${T.menuHint} <b>${esc(progress.raw.name)}</b></div>`);
  body.appendChild(title);
  const items = [
    [S.menu.online, () => actions.online && actions.online(), 'btn'], [S.menu.bot, () => go('botSetup'), 'btn'],
    [S.menu.practice, () => actions.practice && actions.practice(), 'btn'],
    [S.menu.upgrade, () => go('upgrade'), 'btn alt'], [S.menu.skills, () => go('skills'), 'btn alt'], [S.menu.locker, () => go('locker'), 'btn alt'],
  ];
  for (const [label, fn, cls] of items) { const b = h('button', cls, esc(label)); b.onclick = fn; b.style.width = '100%'; body.appendChild(b); }
  return el;
}
