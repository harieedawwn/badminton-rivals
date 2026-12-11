import { S, T } from '../../strings.js';
import { PROGRESS } from '../../config.js';
import { STATS } from '../../meta/catalog.js';
import { statCost } from '../../meta/progress.js';
import { shell, h, fmt } from './kit.js';

export function upgrade({ progress, go }) {
  const sh = shell(S.menu.upgrade, { onBack: () => go('menu'), getXu: () => progress.getEffective().xu });
  const render = () => {
    const e = progress.getEffective(); sh.body.innerHTML = '';
    for (const k of STATS) {
      const lv = e.stats[k], maxed = lv >= PROGRESS.statMax, cost = statCost(lv);
      const pips = Array.from({ length: PROGRESS.statMax }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('');
      const row = h('div', 'card', `<div class="grow"><div class="t">${S.stats[k]}</div><div class="s">${T.level} ${lv}/${PROGRESS.statMax}</div><div class="pips">${pips}</div></div>`);
      const b = h('button', 'btn mini', maxed ? T.max : `${fmt(cost)} ${S.currency}`);
      if (maxed || e.xu < cost) b.classList.add('dim');
      b.onclick = () => { if (progress.buyStat(k)) { render(); sh.updateXu(); } };
      row.appendChild(b); sh.body.appendChild(row);
    }
  };
  render();
  return sh.el;
}
