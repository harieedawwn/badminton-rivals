import { S, T } from '../../strings.js';
import { getSettingsItems } from '../../meta/hooks.js';
import { shell, h, esc, segment, netCard } from './kit.js';
import * as I from '../icons.js';
import { setAnimStyle } from '../../render/characters/animate.js';
import { openLayoutEditor } from '../hud/layoutEditor.js';

export function settings({ progress, go, actions }) {
  const { el, body } = shell(T.settingsTitle, { onBack: () => go('menu') });
  const vol = h('div', 'card'); vol.style.flexDirection = 'column'; vol.style.alignItems = 'stretch';
  vol.innerHTML = `<div class="sect">${I.sound()}<span>${T.volume}</span></div>`;
  const r = h('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round(progress.raw.settings.volume * 100);
  r.style.cssText = 'width:100%;height:44px;accent-color:#2bb3c9'; r.setAttribute('aria-label', T.volume);
  r.oninput = () => progress.setSetting('volume', r.value / 100);
  vol.appendChild(r); body.appendChild(vol);
  const q = actions && actions.quality;
  if (q) {
    const gc = h('div', 'card'); gc.style.cssText = 'flex-direction:column;align-items:stretch';
    gc.appendChild(h('div', 'sect', `${I.graphics()}<span>${esc(S.settings.graphics)}</span>`));
    gc.appendChild(segment(['L', 'M', 'H'].map((k) => ({ k, label: S.settings.gfx[k] })), () => q.tier, (k) => { progress.setSetting('gfx', k); q.choose(k); }));
    body.appendChild(gc);
  }
  body.appendChild(netCard(progress));
  const toggle = (label, get, set) => {
    const row = h('div', 'card'); row.appendChild(h('div', 'grow', `<div class="t">${esc(label)}</div>`));
    const b = h('button', 'btn mini'); const paint = () => { b.className = `btn mini${get() ? '' : ' alt'}`; b.textContent = get() ? S.settings.on : S.settings.off; };
    b.onclick = () => { set(!get()); paint(); }; paint(); row.appendChild(b); body.appendChild(row);
  };
  const ak = h('div', 'card'); ak.style.flexDirection = 'column'; ak.style.alignItems = 'stretch';
  ak.innerHTML = `<div class="t">${esc(T.animStyle.title)}</div>`;
  const arow = h('div'); arow.style.cssText = 'display:flex;gap:8px;margin-top:6px'; ak.appendChild(arow);
  const cur = () => progress.raw.settings.animStyle || 'natural';
  const paintA = () => { for (const b of arow.children) b.className = `btn mini${b.dataset.k === cur() ? '' : ' alt'}`; };
  for (const k of ['natural', 'dynamic', 'gentle']) {
    const b = h('button', 'btn mini', esc(T.animStyle[k])); b.dataset.k = k; b.style.flex = '1';
    b.onclick = () => { progress.setSetting('animStyle', k); setAnimStyle(k); paintA(); }; arow.appendChild(b);
  }
  paintA(); body.appendChild(ak);
  toggle(S.settings.batterySaver, () => progress.raw.settings.saver, (v) => { progress.setSetting('saver', v); if (q) q.setBatterySaver(v); });
  toggle(S.settings.fullscreen, () => progress.raw.settings.fullscreen !== false, (v) => { progress.setSetting('fullscreen', v); if (!v && document.fullscreenElement) document.exitFullscreen().catch(() => {}); });
  const lay = h('div', 'card'); lay.appendChild(h('div', 'grow', `<div class="t">${esc(S.layout.entry)}</div>`));
  const lb = h('button', 'btn mini', `${I.edit()}${esc(S.layout.entry)}`); lb.dataset.act = 'layout'; lay.appendChild(lb); body.appendChild(lay);
  lb.onclick = () => { el.style.display = 'none'; openLayoutEditor(el.parentNode, { progress, onClose: () => { el.style.display = ''; } }); };
  for (const it of getSettingsItems()) toggle(it.label, it.get, it.set);
  return el;
}
