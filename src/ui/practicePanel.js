// Tập luyện quick panel: top of the court, collapsible. DOM over canvas; no state beyond the controller opts.
import { S } from '../strings.js';

const CSS = `
.pp{position:absolute;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(92vw,340px);pointer-events:auto;
  font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#1f2b4a;touch-action:manipulation}
.pp .bar{width:100%;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px;border:0;border-radius:16px;
  background:rgba(255,255,255,.9);box-shadow:0 3px 10px rgba(20,40,60,.18);font:inherit;font-weight:700;font-size:14px;color:inherit}
.pp .bar i{font-style:normal;transition:transform .2s}
.pp.open .bar i{transform:rotate(180deg)}
.pp .body{display:none;margin-top:6px;padding:10px;border-radius:16px;background:rgba(255,255,255,.92);box-shadow:0 3px 10px rgba(20,40,60,.18)}
.pp.open .body{display:block}
.pp h4{margin:4px 2px 6px;font-size:12px;font-weight:600;opacity:.65}
.pp .seg{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
.pp button.opt{min-height:44px;padding:6px 12px;border-radius:12px;border:2px solid transparent;background:#eef1f7;font:inherit;font-weight:600;font-size:14px;color:inherit;text-align:left;overflow-wrap:anywhere}
.pp button.opt.on{background:#fff1e6;border-color:#f27a2a;color:#c2561c}
.pp button.sw{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%}
.pp button.sw::after{content:'';flex:none;width:34px;height:20px;border-radius:10px;background:#c9cfdb;box-shadow:inset 0 0 0 2px #c9cfdb}
.pp button.sw.on::after{background:radial-gradient(circle at 75% 50%,#fff 7px,transparent 8px),#f27a2a}
`;

const MODES = [['still', 'still'], ['chase', 'chase'], ['lob', 'lob']];

// ctl = practice controller (opts); skills = [{id, name}] (P06 fills the list). onTap = ui tap sound.
export function createPracticePanel(ui, ctl, { skills = [{ id: 'wind', name: S.skillStarter }], onTap = () => {} } = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'pp';
  const P = S.practice;
  el.innerHTML = `<button class="bar" type="button"><span>${P.panel}</span><i>▾</i></button>
    <div class="body">
      <h4>${P.bot}</h4><div class="seg" data-g="mode">${MODES.map(([k]) => `<button class="opt" type="button" data-mode="${k}">${P[k]}</button>`).join('')}</div>
      <div class="seg"><button class="opt sw" type="button" data-sw="instantStamina">${P.instantStamina}</button>
        <button class="opt sw" type="button" data-sw="instantCooldown">${P.instantCooldown}</button></div>
      <h4>${P.skill}</h4><div class="seg" data-g="skill">${skills.map((k) => `<button class="opt" type="button" data-skill="${k.id}">${k.name}</button>`).join('')}</div>
    </div>`;
  ui.appendChild(el);
  const sync = () => {
    for (const b of el.querySelectorAll('[data-mode]')) b.classList.toggle('on', b.dataset.mode === ctl.opts.botMode);
    for (const b of el.querySelectorAll('[data-sw]')) b.classList.toggle('on', !!ctl.opts[b.dataset.sw]);
    for (const b of el.querySelectorAll('[data-skill]')) b.classList.toggle('on', b.dataset.skill === ctl.opts.skill);
  };
  if (!ctl.opts.skill && skills[0]) ctl.opts.skill = skills[0].id;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    onTap();
    if (b.classList.contains('bar')) el.classList.toggle('open');
    else if (b.dataset.mode) ctl.opts.botMode = b.dataset.mode;
    else if (b.dataset.sw) ctl.opts[b.dataset.sw] = !ctl.opts[b.dataset.sw];
    else if (b.dataset.skill) ctl.opts.skill = b.dataset.skill;
    sync();
  });
  sync();
  return { el, sync, dispose() { el.remove(); st.remove(); } };
}
