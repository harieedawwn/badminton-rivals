import { S, T } from '../../strings.js';
import { getSettingsItems } from '../../meta/hooks.js';
import { shell, h, esc } from './kit.js';

export function settings({ progress, go }) {
  const { el, body } = shell(T.settingsTitle, { onBack: () => go('menu') });
  const vol = h('div', 'card'); vol.style.flexDirection = 'column'; vol.style.alignItems = 'stretch';
  vol.innerHTML = `<div class="t">${T.volume}</div>`;
  const r = h('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round(progress.raw.settings.volume * 100);
  r.style.cssText = 'width:100%;height:44px;accent-color:#2bb3c9'; r.setAttribute('aria-label', T.volume);
  r.oninput = () => progress.setSetting('volume', r.value / 100);
  vol.appendChild(r); body.appendChild(vol);
  const toggle = (label, get, set) => {
    const row = h('div', 'card'); row.appendChild(h('div', 'grow', `<div class="t">${esc(label)}</div>`));
    const b = h('button', 'btn mini'); const paint = () => { b.className = `btn mini${get() ? '' : ' alt'}`; b.textContent = get() ? 'Bật' : 'Tắt'; };
    b.onclick = () => { set(!get()); paint(); }; paint(); row.appendChild(b); body.appendChild(row);
  };
  toggle(S.settings.batterySaver, () => progress.raw.settings.saver, (v) => progress.setSetting('saver', v));
  for (const it of getSettingsItems()) toggle(it.label, it.get, it.set);
  return el;
}
