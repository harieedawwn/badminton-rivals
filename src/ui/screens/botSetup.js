import { S, T } from '../../strings.js';
import { shell, h, esc } from './kit.js';

export function botSetup({ progress, go, actions }) {
  const { el, body } = shell(T.botSetup.title, { onBack: () => go('menu') });
  const opt = { level: S.bot.easy, points: 11, noSkill: false };
  const seg = (label, items, get, set) => {
    const box = h('div', 'card'); box.style.flexDirection = 'column'; box.style.alignItems = 'stretch';
    box.appendChild(h('div', 't', esc(label)));
    const row = h('div', 'seg');
    const draw = () => { row.innerHTML = ''; for (const [v, text] of items) { const b = h('button', get() === v ? 'on' : '', esc(text)); b.onclick = () => { set(v); draw(); }; row.appendChild(b); } };
    draw(); box.appendChild(row); body.appendChild(box);
  };
  seg(T.botSetup.level, [S.bot.easy, S.bot.medium, S.bot.hard, S.bot.expert].map((x) => [x, x]), () => opt.level, (v) => { opt.level = v; });
  seg(T.botSetup.points, [[11, '11'], [21, '21']], () => opt.points, (v) => { opt.points = v; });
  const ns = h('button', 'btn red', esc(S.online.noSkill));
  ns.style.width = '100%'; ns.classList.toggle('alt', true);
  const paint = () => { ns.className = opt.noSkill ? 'btn red' : 'btn alt'; ns.style.color = opt.noSkill ? '#fff' : '#d93a35'; };
  ns.onclick = () => { opt.noSkill = !opt.noSkill; paint(); }; paint(); body.appendChild(ns);
  const play = h('button', 'btn', T.botSetup.play); play.style.width = '100%';
  play.onclick = () => actions.bot && actions.bot({ ...opt, noSkill: opt.noSkill || progress.getEffective().skill === null });
  body.appendChild(play);
  return el;
}
