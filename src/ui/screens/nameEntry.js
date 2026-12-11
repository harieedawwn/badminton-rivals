import { S, T } from '../../strings.js';
import { PROGRESS } from '../../config.js';
import { shell, h } from './kit.js';

export function nameEntry({ progress, go }) {
  const { el, body } = shell(S.title);
  body.style.justifyContent = 'center';
  const card = h('div', 'card');
  card.style.flexDirection = 'column'; card.style.alignItems = 'stretch';
  card.innerHTML = `<div class="t">${S.enterName}</div>`;
  const inp = h('input'); inp.type = 'text'; inp.maxLength = PROGRESS.nameMax; inp.placeholder = T.nameHint;
  inp.autocomplete = 'off'; inp.autocapitalize = 'words'; inp.enterKeyHint = 'done'; inp.setAttribute('aria-label', S.enterName);
  const ok = h('button', 'btn dim', T.start);
  const check = () => ok.classList.toggle('dim', inp.value.trim().length < PROGRESS.nameMin);
  inp.addEventListener('input', check);
  const submit = () => { if (progress.setName(inp.value)) go('menu'); };
  ok.onclick = submit; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  card.append(inp, ok); body.appendChild(card);
  return el;
}
