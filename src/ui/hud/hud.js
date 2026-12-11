// In-match HUD: score, short callouts, result. DOM over canvas; updates only on change.
import { S } from '../../strings.js';

const CSS = `
.hud{position:absolute;inset:0;pointer-events:none;font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#1f2b4a}
.hud .score{position:absolute;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center}
.hud .pill{min-width:74px;padding:5px 10px;border-radius:14px;background:rgba(255,255,255,.86);box-shadow:0 3px 10px rgba(20,40,60,.18);
  display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:600}
.hud .pill span{max-width:96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud .pill b{font-size:20px;font-variant-numeric:tabular-nums;font-weight:700}
.hud .pill.srv::before{content:'';width:7px;height:7px;border-radius:50%;background:#f27a2a;flex:none}
.hud .pill.me{color:#c2561c}.hud .pill.op{color:#2d5f99}
.hud .call{position:absolute;left:0;right:0;top:24%;text-align:center;font-size:30px;font-weight:700;color:#fff;
  text-shadow:0 2px 0 rgba(31,43,74,.55),0 4px 14px rgba(20,40,60,.4);opacity:0;transform:scale(.7)}
.hud .call.show{animation:brCall 620ms ease-out forwards}
@keyframes brCall{0%{opacity:0;transform:scale(.7)}19%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.04)}}
.hud .result{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);padding:18px 26px;border-radius:20px;background:rgba(255,255,255,.94);
  box-shadow:0 8px 30px rgba(20,40,60,.25);text-align:center;display:none;pointer-events:auto}
.hud .result h2{margin:0 0 4px;font-size:30px}.hud .result p{margin:0 0 12px;font-size:20px;font-variant-numeric:tabular-nums}
.hud .result button{font:inherit;font-weight:700;font-size:16px;padding:10px 22px;border-radius:14px;border:0;background:#f27a2a;color:#fff;min-height:48px}
`;

export function createHud(ui, { names = [S.hud.you, S.hud.bot], onReplay } = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'hud';
  el.innerHTML = `<div class="score"><div class="pill me"><span></span><b>0</b></div><div class="pill op"><b>0</b><span></span></div></div>
    <div class="call"></div><div class="result"><h2></h2><p></p><button>${S.match.replay}</button></div>`;
  ui.appendChild(el);
  const pills = el.querySelectorAll('.pill'), call = el.querySelector('.call'), res = el.querySelector('.result');
  pills[0].querySelector('span').textContent = names[0];
  pills[1].querySelector('span').textContent = names[1];
  res.querySelector('button').addEventListener('click', () => { res.style.display = 'none'; onReplay && onReplay(); });
  let last = '', timers = [];

  function callout(key, delay = 0) {
    const text = S.callout[key];
    if (!text) return;
    const show = () => { call.textContent = text; call.classList.remove('show'); void call.offsetWidth; call.classList.add('show'); };
    if (delay) timers.push(setTimeout(show, delay * 1000)); else show();
  }
  return {
    el, callout,
    score(score, server) {
      const k = score.join(':') + server;
      if (k === last) return;
      last = k;
      pills[0].querySelector('b').textContent = score[0];
      pills[1].querySelector('b').textContent = score[1];
      pills[0].classList.toggle('srv', server === 0);
      pills[1].classList.toggle('srv', server === 1);
    },
    result(won, score) {
      res.querySelector('h2').textContent = won ? S.hud.win : S.hud.lose;
      res.querySelector('p').textContent = score.join(' – ');
      res.style.display = 'block';
    },
    dispose() { timers.forEach(clearTimeout); el.remove(); st.remove(); },
  };
}
