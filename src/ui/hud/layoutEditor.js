// `Tùy chỉnh nút`: drag every HUD control over a court preview, 8 px snap, kept in the safe area, no overlaps.
import { S } from '../../strings.js';
import { IDS, orientationOf, getLayout, setLayout, defaultLayout, rectOf, snapClamp, overlapsAny, fitLayout } from '../../meta/layout.js';
import { safeInsets } from '../../input/safe.js';

const CSS = `
.led{position:absolute;inset:0;pointer-events:auto;touch-action:none;font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#1f2b4a;overflow:hidden;
  background:linear-gradient(180deg,#8fc7a8,#6fb08f);-webkit-user-select:none;user-select:none}
.led .court{position:absolute;left:14%;right:14%;top:8%;bottom:30%;border:3px solid rgba(255,255,255,.85);border-radius:4px}
.led .court::before{content:'';position:absolute;left:0;right:0;top:50%;border-top:3px solid rgba(255,255,255,.9)}
.led .court::after{content:'';position:absolute;top:0;bottom:0;left:50%;border-left:2px solid rgba(255,255,255,.6)}
.led .hint{position:absolute;left:0;right:0;top:calc(14px + env(safe-area-inset-top));text-align:center;font-weight:600;font-size:14px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.45);padding:0 70px;pointer-events:none}
.led .c{box-sizing:border-box;position:absolute;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;text-align:center;line-height:1.1;cursor:grab;
  background:rgba(255,255,255,.9);color:#1f2b4a;box-shadow:0 4px 14px rgba(20,40,60,.3);border:2px dashed #2bb3c9;touch-action:none}
.led .c.circ{border-radius:50%}.led .c.zone{border-radius:18px;background:rgba(255,255,255,.55)}
.led .c.drag{box-shadow:0 8px 22px rgba(20,40,60,.4);z-index:2}.led .c.bad{border-color:#d93a35;animation:ledShake .25s}
@keyframes ledShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.led .bar{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;z-index:3}
.led .bar button{font:inherit;font-weight:700;font-size:16px;min-height:48px;min-width:112px;padding:0 18px;border:0;border-radius:16px;background:#fff;color:#1f2b4a;box-shadow:0 3px 10px rgba(20,40,60,.25)}
.led .bar button.go{background:#f27a2a;color:#fff;box-shadow:0 4px 0 #c2561c}
`;
const LABEL = { move: S.controls.move, swing: S.layout.swingShort, jump: S.controls.jump, skill: S.controls.skill, pause: S.controls.pause };

// host: element the editor fills (the #ui root). progress: {raw, setSetting}. Returns {el, close}.
export function openLayoutEditor(host, { progress, onClose = () => {} }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'led';
  el.innerHTML = `<div class="court"></div><div class="hint">${S.layout.hint}</div><div class="bar"><button class="reset">${S.layout.reset}</button><button class="go save">${S.layout.save}</button></div>`;
  host.appendChild(el);
  const W = () => el.clientWidth || innerWidth, H = () => el.clientHeight || innerHeight;
  const o = orientationOf(W(), H());
  let lay = fitLayout(getLayout(progress.raw.settings, o), W(), H(), safeInsets());
  const nodes = {};
  for (const id of IDS) {
    const n = document.createElement('div'); n.className = `c ${id === 'move' ? 'zone' : 'circ'}`; n.dataset.ctl = id; n.textContent = LABEL[id];
    el.appendChild(n); nodes[id] = n;
  }
  const paint = () => {
    for (const id of IDS) { const r = rectOf(id, lay[id], W(), H()); const s = nodes[id].style; s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px'; }
  };
  paint();
  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    const n = e.target.closest && e.target.closest('.c'); if (!n || drag) return;
    const id = n.dataset.ctl, r = n.getBoundingClientRect(), b = el.getBoundingClientRect();
    drag = { pid: e.pointerId, id, n, start: lay[id].slice(), gx: e.clientX - (r.left + r.width / 2), gy: e.clientY - (r.top + r.height / 2), b };
    n.classList.add('drag'); n.classList.remove('bad');
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const cx = (e.clientX - drag.gx - drag.b.left) / W() * 100, cy = (e.clientY - drag.gy - drag.b.top) / H() * 100;
    lay[drag.id] = snapClamp(drag.id, cx, cy, W(), H(), safeInsets()); paint();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const { id, n, start } = drag; drag = null; n.classList.remove('drag');
    if (overlapsAny(lay, id, W(), H())) { lay[id] = start; n.classList.add('bad'); setTimeout(() => n.classList.remove('bad'), 300); paint(); }
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.querySelector('.reset').onclick = () => { lay = fitLayout(defaultLayout(o), W(), H(), safeInsets()); paint(); };
  const close = () => { el.remove(); st.remove(); onClose(); };
  el.querySelector('.save').onclick = () => { setLayout(progress.raw.settings, o, lay); progress.setSetting('layout', progress.raw.settings.layout); close(); };
  return { el, close, get layout() { return lay; } };
}
