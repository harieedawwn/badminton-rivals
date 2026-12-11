// Shared DOM helpers + CSS for the meta screens. Tokens follow docs/DESIGN.md (cream/teal/orange, soft white cards).
import { S, T } from '../../strings.js';
import { back, coin } from '../icons.js';

const CSS = `
.scr{position:absolute;inset:0;pointer-events:auto;font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#1f2b4a;display:flex;flex-direction:column;
  background:linear-gradient(180deg,rgba(223,233,242,.94),rgba(238,240,234,.97));padding:inherit;box-sizing:border-box;overflow:hidden}
.scr *{box-sizing:border-box}
.scr .bar{display:flex;align-items:center;gap:8px;padding:10px 12px;flex:none}
.scr .bar h2{margin:0;font-size:20px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.scr .body{flex:1;min-height:0;overflow-y:auto;padding:4px 14px 18px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
.scr button{font:inherit;color:inherit;border:0;cursor:pointer;touch-action:manipulation}
.scr .ibtn{width:44px;height:44px;border-radius:14px;background:#fff;box-shadow:0 3px 10px rgba(20,40,60,.16);display:grid;place-items:center;flex:none}
.scr .ibtn .ic{width:22px;height:22px}
.scr .xu{display:flex;align-items:center;gap:6px;font-weight:700;font-variant-numeric:tabular-nums;background:#fff;border-radius:14px;padding:0 12px;height:44px;box-shadow:0 3px 10px rgba(20,40,60,.16);max-width:46%}
.scr .xu span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.scr .card{background:#fff;border-radius:18px;box-shadow:0 4px 14px rgba(20,40,60,.12);padding:12px 14px;display:flex;align-items:center;gap:12px;min-width:0}
.scr .card .grow{flex:1;min-width:0}
.scr .card .t{font-weight:700;font-size:16px;overflow:hidden;text-overflow:ellipsis}
.scr .card .s{font-size:13px;opacity:.7;margin-top:2px}
.scr .btn{min-height:48px;padding:0 18px;border-radius:16px;background:#f27a2a;color:#fff;font-weight:700;font-size:16px;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 0 #c2561c}
.scr .btn:active{transform:translateY(2px);box-shadow:0 2px 0 #c2561c}
.scr .btn.alt{background:#fff;color:#1f2b4a;box-shadow:0 3px 10px rgba(20,40,60,.16)}
.scr .btn.red{background:#d93a35;box-shadow:0 4px 0 #a52622}
.scr .btn.mini{min-height:44px;padding:0 14px;font-size:14px;border-radius:14px;flex:none}
.scr .btn[disabled],.scr .btn.dim{opacity:.45;pointer-events:none}
.scr .ic.lock{color:#6b7893}
.scr input[type=text]{font:inherit;font-size:18px;font-weight:600;width:100%;min-height:52px;border-radius:16px;border:2px solid #cfd8e3;padding:0 14px;background:#fff;color:#1f2b4a;-webkit-user-select:text;user-select:text}
.scr input[type=text]:focus{outline:0;border-color:#2bb3c9}
.scr .seg{display:flex;gap:6px;flex-wrap:wrap}
.scr .seg button{flex:1 1 0;min-width:68px;min-height:44px;border-radius:14px;background:#fff;font-weight:600;font-size:14px;box-shadow:0 2px 8px rgba(20,40,60,.12)}
.scr .seg button.on{background:#2bb3c9;color:#fff}
.scr .pips{display:flex;gap:3px;margin-top:6px}.scr .pips i{flex:1;height:6px;border-radius:3px;background:#dfe6ee}.scr .pips i.f{background:#2bb3c9}
.scr .tier{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.6;margin:6px 2px 0}
.scr .badge{font-size:12px;font-weight:700;border-radius:10px;padding:3px 8px;background:#e6f6f1;color:#1f7a5e}
.scr .lockbox{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:#eef1f6;flex:none}
.scr .swatch{display:flex;gap:3px;flex:none}.scr .swatch i{width:16px;height:30px;border-radius:8px;display:block;border:1px solid rgba(0,0,0,.08)}
`;
let injected = false;
export function injectCss() { if (injected) return; injected = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

export function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => Math.floor(n).toLocaleString('vi-VN');
export const xuBadge = (n) => `<div class="xu">${coin()}<span>${fmt(n)} ${S.currency}</span></div>`;

// Screen shell: top bar with back button, title and optional Xu badge. Returns {el, body, refresh}.
export function shell(title, { onBack, getXu } = {}) {
  injectCss();
  const el = h('div', 'scr');
  const bar = h('div', 'bar');
  if (onBack) { const b = h('button', 'ibtn', back()); b.setAttribute('aria-label', T.back); b.onclick = onBack; bar.appendChild(b); }
  bar.appendChild(h('h2', '', esc(title)));
  const xu = getXu ? h('div') : null;
  if (xu) bar.appendChild(xu);
  const body = h('div', 'body');
  el.append(bar, body);
  let xuEl = xu;
  const upd = () => { if (!xuEl) return; const n = h('div', '', xuBadge(getXu())).firstChild; xuEl.replaceWith(n); xuEl = n; };
  if (xu) upd();
  return { el, body, updateXu: upd };
}
