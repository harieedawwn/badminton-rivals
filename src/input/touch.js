// Touch controls (docs/spec/game.md Controls, docs/DESIGN.md UI): floating left stick, short fixed right
// stick (release-to-swing), `Nhảy` hold button, skill button placeholder. Multi-touch via pointer ids.
// Also keyboard (desktop) and a test hook: inject({mx, my, swing:{x,y}, jump}).
import { CONTROL, SWING } from '../config.js';
import { S } from '../strings.js';

const CSS = `
.ctl{position:absolute;left:0;right:0;bottom:0;height:27%;pointer-events:auto;touch-action:none;font-family:'Be Vietnam Pro',system-ui,sans-serif;}
.ctl *{box-sizing:border-box}
.ctl .base{position:absolute;border-radius:50%;background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.75);box-shadow:0 4px 14px rgba(20,40,60,.22);pointer-events:none}
.ctl .knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 3px 10px rgba(20,40,60,.28)}
.ctl .lstick{width:112px;height:112px;margin:-56px 0 0 -56px;opacity:0;transition:opacity .12s}
.ctl .lstick.on{opacity:1}
.ctl .rstick{width:120px;height:120px;right:22px;top:50%;margin-top:-60px}
.ctl .btn{position:absolute;width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.82);box-shadow:0 4px 14px rgba(20,40,60,.25);
  display:flex;align-items:center;justify-content:center;color:#1f2b4a;font-weight:700;font-size:15px;pointer-events:none;transition:transform .08s}
.ctl .btn.down{transform:scale(.92);background:#fff}
.ctl .jump{right:156px;top:58%}
.ctl .skill{right:156px;top:20%;width:58px;height:58px;font-size:12px;opacity:.5;
  background:conic-gradient(rgba(255,255,255,.35) calc(var(--cd,0)*1turn),rgba(255,255,255,.88) 0)}
.ctl .skill.ready{opacity:1}.ctl .skill.on{background:#fff;box-shadow:0 0 0 3px #4a86c9,0 4px 14px rgba(20,40,60,.25)}
.ctl .skill.meter{background:conic-gradient(#5b3fd1 calc(var(--m,0)*1turn),rgba(255,255,255,.55) 0)}
.ctl .skill.meter.ready{background:#5b3fd1;color:#fff}
.ctl .skill i{position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);font-style:normal;font-size:11px;font-weight:700;line-height:1;
  padding:2px 6px;border-radius:8px;background:#1f2b4a;color:#fff;font-variant-numeric:tabular-nums}
.ctl .skill i:empty{display:none}
.ctl .ghost{position:absolute;color:#fff;font-size:12px;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.45);white-space:nowrap;pointer-events:none;transform:translateX(-50%);transition:opacity .4s}
.ctl .ghost.gone{opacity:0}
`;

export function createTouchInput(ui, { showSkill = true } = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'ctl';
  el.innerHTML = `<div class="base lstick"><div class="knob"></div></div>
    <div class="base rstick"><div class="knob"></div></div>
    <div class="btn jump">${S.controls.jump}</div>
    <div class="btn skill">${S.controls.skill}<i></i></div>
    <div class="ghost gl" style="left:25%;top:44%">${S.controls.move}</div>
    <div class="ghost gr" style="right:-38px;bottom:4px;transform:none;width:200px;text-align:center;white-space:normal">${S.controls.swing}</div>`;
  ui.appendChild(el);
  const lst = el.querySelector('.lstick'), lknob = lst.firstElementChild;
  const rst = el.querySelector('.rstick'), rknob = rst.firstElementChild;
  const jumpB = el.querySelector('.jump'), skillB = el.querySelector('.skill');
  if (!showSkill) skillB.style.display = 'none';

  // ghost labels: fade after a few uses (stored)
  const uses = JSON.parse(localStorage.getItem('br.ghost') || '{"l":0,"r":0}');
  const ghosts = { l: el.querySelector('.gl'), r: el.querySelector('.gr') };
  const syncGhost = () => { for (const k in ghosts) ghosts[k].classList.toggle('gone', uses[k] >= CONTROL.ghostUses); };
  const used = (k) => { if (uses[k] < CONTROL.ghostUses) { uses[k]++; try { localStorage.setItem('br.ghost', JSON.stringify(uses)); } catch { /* private mode */ } syncGhost(); } };
  syncGhost();

  const L = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  const R = { id: -1, cx: 0, cy: 0, x: 0, y: 0 };
  let jumpId = -1, jumpHeld = false, jumpEdge = false, swingQ = null, skillEdge = false, skillKey = '';
  const keys = new Set();
  let inj = null;

  const pos = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  const inCircle = (e, node, pad) => { const r = node.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= r.width / 2 + pad; };

  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (showSkill && inCircle(e, skillB, 8)) { skillEdge = true; skillB.classList.add('down'); setTimeout(() => skillB.classList.remove('down'), 120); return; }
    if (jumpId < 0 && inCircle(e, jumpB, 10)) { jumpId = e.pointerId; jumpHeld = true; jumpEdge = true; jumpB.classList.add('down'); }
    else if (R.id < 0 && inCircle(e, rst, 26)) {
      const r = rst.getBoundingClientRect();
      R.id = e.pointerId; R.cx = r.left + r.width / 2; R.cy = r.top + r.height / 2; moveR(e);
    } else if (L.id < 0) {
      const [x, y, r] = pos(e);
      if (x > r.width * 0.55) return;
      L.id = e.pointerId; L.ox = x; L.oy = y; L.x = 0; L.y = 0;
      lst.style.left = x + 'px'; lst.style.top = y + 'px'; lst.classList.add('on'); lknob.style.transform = '';
    } else return;
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  });
  function moveR(e) {
    let dx = e.clientX - R.cx, dy = e.clientY - R.cy;
    const d = Math.hypot(dx, dy), m = SWING.stickRadiusPx;
    if (d > m) { dx *= m / d; dy *= m / d; }
    R.x = dx / m; R.y = -dy / m;
    rknob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId === R.id) moveR(e);
    else if (e.pointerId === L.id) {
      const [x, y] = pos(e), m = CONTROL.leftRadiusPx;
      let dx = x - L.ox, dy = y - L.oy; const d = Math.hypot(dx, dy);
      if (d > m) { dx *= m / d; dy *= m / d; }
      L.x = dx / m; L.y = -dy / m;
      lknob.style.transform = `translate(${dx}px,${dy}px)`;
    }
  });
  const up = (e) => {
    if (e.pointerId === R.id) {
      R.id = -1; swingQ = { x: R.x, y: R.y }; R.x = 0; R.y = 0; rknob.style.transform = ''; used('r');
    } else if (e.pointerId === L.id) {
      L.id = -1; L.x = 0; L.y = 0; lst.classList.remove('on'); used('l');
    } else if (e.pointerId === jumpId) { jumpId = -1; jumpHeld = false; jumpB.classList.remove('down'); }
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  // keyboard: WASD/arrows move, Space jump, I clear / K smash-drive / J drop (aim = move x)
  const kd = (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' && !keys.has(' ')) jumpEdge = true;
    if (k === 'e' && !keys.has('e')) skillEdge = true;
    if (!keys.has(k)) {
      const ax = (keys.has('d') || keys.has('arrowright') ? 0.8 : 0) - (keys.has('a') || keys.has('arrowleft') ? 0.8 : 0);
      if (k === 'i') swingQ = { x: ax, y: 1 };
      if (k === 'k') swingQ = { x: ax, y: -1 };
      if (k === 'j') swingQ = { x: ax * 0.2, y: 0.1 };
    }
    keys.add(k);
  };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  addEventListener('keydown', kd); addEventListener('keyup', ku);

  const out = { mx: 0, mz: 0, aimX: 0, swing: null, jumpDown: false, jumpHeld: false, skill: false };
  return {
    el,
    // Called once per fixed step. Near player: screen right = +X, screen up = −Z.
    read() {
      let sx = L.x, sy = L.y;
      const kx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const ky = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      if (kx || ky) { const n = Math.hypot(kx, ky); sx = kx / n * 0.8; sy = ky / n * 0.8; if (keys.has('shift')) { sx /= 0.8; sy /= 0.8; } }
      if (inj) { sx = inj.mx ?? 0; sy = inj.my ?? 0; if (inj.swing) { swingQ = inj.swing; inj.swing = null; } if (inj.skill) { skillEdge = true; inj.skill = false; } if (inj.jump && !jumpHeld) jumpEdge = true; jumpHeld = !!inj.jump || jumpId >= 0; }
      out.mx = sx; out.mz = -sy;
      out.aimX = R.id >= 0 ? R.x : (kx * 0.8);
      out.swing = swingQ; swingQ = null;
      out.jumpDown = jumpEdge; jumpEdge = false;
      out.skill = skillEdge; skillEdge = false;
      out.jumpHeld = jumpHeld || keys.has(' ');
      return out;
    },
    setSkillState(s) { skillB.classList.toggle('ready', s === 'ready'); },
    // u = skills.ui(0): {ready, active, cd 0..1 remaining, meter 0..1|null, cost}. DOM touched only on change.
    setSkill(u) {
      const key = u ? `${u.ready}${u.active}${Math.round(u.cd * 40)}${u.meter == null ? '' : Math.round(u.meter * 40)}${u.cost}` : '-';
      if (key === skillKey) return;
      skillKey = key;
      if (!u) { skillB.style.display = 'none'; return; }
      skillB.style.display = '';
      skillB.classList.toggle('ready', u.ready);
      skillB.classList.toggle('on', u.active);
      skillB.classList.toggle('meter', u.meter != null);
      skillB.style.setProperty('--cd', u.cd.toFixed(3));
      skillB.style.setProperty('--m', (u.meter ?? 0).toFixed(3));
      skillB.querySelector('i').textContent = u.cost ? String(u.cost) : '';
    },
    inject(v) { inj = v ? { ...v } : null; },
    dispose() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); el.remove(); st.remove(); },
  };
}
