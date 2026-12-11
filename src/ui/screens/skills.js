import { S, T } from '../../strings.js';
import { PROGRESS } from '../../config.js';
import { SKILLS } from '../../meta/catalog.js';
import { skillPrice } from '../../meta/progress.js';
import { lock } from '../icons.js';
import { shell, h, fmt, esc } from './kit.js';

export function skills({ progress, go }) {
  const sh = shell(S.menu.skills, { onBack: () => go('menu'), getXu: () => progress.getEffective().xu });
  const render = () => {
    const e = progress.getEffective(); sh.body.innerHTML = '';
    const none = h('div', 'card', `<div class="grow"><div class="t">${esc(T.noSkillChoice)}</div></div>`);
    const nb = h('button', `btn mini${e.skill === null ? ' alt' : ''}`, e.skill === null ? T.equipped : T.equip);
    nb.onclick = () => { progress.selectSkill(null); render(); };
    none.appendChild(nb); sh.body.appendChild(none);
    let tier = '';
    for (const sk of SKILLS) {
      if (sk.tier !== tier) { tier = sk.tier; sh.body.appendChild(h('div', 'tier', T.tiers[tier])); }
      const owned = e.skills.includes(sk.id), price = skillPrice(sk.id);
      const row = h('div', 'card');
      row.appendChild(owned ? h('div', 'badge', T.tiers[sk.tier][0]) : h('div', 'lockbox', lock()));
      row.appendChild(h('div', 'grow', `<div class="t">${esc(T.skillNames[sk.id])}</div><div class="s">${T.tiers[sk.tier]}</div>`));
      const on = progress.raw.skill === sk.id || (e.skill === sk.id);
      const b = h('button', 'btn mini', owned ? (on ? T.equipped : T.equip) : `${fmt(price)} ${S.currency}`);
      if (owned && on) b.classList.add('alt');
      if (!owned && e.xu < price) b.classList.add('dim');
      b.onclick = () => { if (owned) progress.selectSkill(sk.id); else if (!progress.buySkill(sk.id)) return; render(); sh.updateXu(); };
      row.appendChild(b); sh.body.appendChild(row);
    }
  };
  render();
  return sh.el;
}
