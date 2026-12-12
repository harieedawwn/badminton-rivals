// `Đấu Online`: mode (`Đấu thường` / red `Không sử dụng skill`, host's choice wins), `Tạo phòng`, `Vào phòng`,
// `Ghép trận` dimmed + shared lock. Room logic lives in src/net/lobby.js (actions.lobby).
import { S } from '../../strings.js';
import { lock } from '../icons.js';
import { shell, h, esc, netCard } from './kit.js';

const CSS = `.scr .code{font-size:44px;font-weight:700;letter-spacing:.18em;text-align:center;font-variant-numeric:tabular-nums;padding:6px 0}
.scr .codein{font:inherit;font-size:26px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;text-align:center;width:100%;min-width:0;
  height:52px;border-radius:14px;border:2px solid #d5dde6;background:#fff;color:#1f2b4a}
.scr .nstat{min-height:22px;text-align:center;font-size:15px;overflow-wrap:anywhere}.scr .nstat.err{color:#d93a35;font-weight:700}`;
let cssDone = false;

export function online({ progress, go, actions }) {
  const lobby = actions.lobby;
  const { el, body } = shell(S.online.title, { onBack: () => { lobby && lobby.cancel(); go('menu'); } });
  if (!cssDone) { cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  const opt = { noSkill: progress.getEffective().skill === null };
  const full = (b) => { b.style.width = '100%'; return b; };

  const modes = h('div', 'card'); modes.style.flexDirection = 'column'; modes.style.alignItems = 'stretch';
  const normal = full(h('button', 'btn', esc(S.online.normal))), ns = full(h('button', 'btn', esc(S.online.noSkill)));
  const paint = () => {
    normal.className = opt.noSkill ? 'btn alt' : 'btn';
    ns.className = opt.noSkill ? 'btn red' : 'btn alt'; ns.style.color = opt.noSkill ? '#fff' : '#d93a35';
  };
  normal.onclick = () => { opt.noSkill = false; paint(); };
  ns.onclick = () => { opt.noSkill = true; paint(); };
  paint(); modes.append(normal, ns); body.appendChild(modes);

  body.appendChild(netCard(progress));
  const create = full(h('button', 'btn', esc(S.online.createRoom)));
  const codeCard = h('div', 'card'); codeCard.style.cssText = 'flex-direction:column;align-items:stretch;display:none';
  const codeEl = h('div', 'code'), copy = full(h('button', 'btn mini alt', esc(S.online.copy)));
  codeCard.append(h('div', 't', esc(S.online.code)), codeEl, copy);
  body.append(create, codeCard);

  const joinCard = h('div', 'card'); joinCard.style.cssText = 'flex-direction:column;align-items:stretch';
  const inp = h('input', 'codein'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', S.online.code); inp.placeholder = '•••••';
  const joinBtn = full(h('button', 'btn', esc(S.online.join)));
  joinCard.append(h('div', 't', esc(S.online.joinRoom)), inp, joinBtn);
  body.appendChild(joinCard);

  const mm = full(h('button', 'btn dim', `${lock()} ${esc(S.online.matchmaking)}`)); mm.disabled = true; mm.setAttribute('aria-disabled', 'true');
  body.appendChild(mm);
  const stat = h('div', 'nstat'); body.appendChild(stat);

  const say = (text, isErr) => { stat.textContent = text || ''; stat.classList.toggle('err', !!isErr); };
  const ERR = { notFound: S.online.notFound, full: S.online.full, net: S.online.netError, version: S.online.version };
  lobby.setStatus((k, d) => {
    if (k === 'code') { codeEl.textContent = d; codeCard.style.display = 'flex'; say(S.online.waiting); }
    else if (k === 'connecting') say(S.online.connecting);
    else if (k === 'mode') say(`${S.online.hostMode}: ${d.noSkill ? S.online.noSkill : S.online.normal}`);
    else if (ERR[k]) { say(ERR[k], true); create.disabled = false; joinBtn.disabled = false; }
  });

  create.onclick = async () => {
    create.disabled = true; say(S.online.connecting);
    const code = await lobby.host({ noSkill: opt.noSkill });
    if (!code) create.disabled = false;
  };
  copy.onclick = () => {
    const t = codeEl.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { copy.textContent = S.online.copied; }, () => {
      const r = document.createRange(); r.selectNodeContents(codeEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    });
  };
  inp.oninput = () => { const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (v !== inp.value) inp.value = v; };
  const doJoin = async () => {
    const code = inp.value;
    if (code.length !== 5) { inp.focus(); return; }
    joinBtn.disabled = true;
    const ok = await lobby.join(code);
    if (!ok) joinBtn.disabled = false;
  };
  joinBtn.onclick = doJoin;
  inp.onkeydown = (e) => { if (e.key === 'Enter') doJoin(); };
  return el;
}
