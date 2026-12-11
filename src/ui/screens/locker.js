import * as THREE from 'three';
import { S, T } from '../../strings.js';
import { PROGRESS } from '../../config.js';
import { LOOKS } from '../../render/characters/looks.js';
import { lock } from '../icons.js';
import { shell, h, fmt } from './kit.js';

// 3D preview uses createCharacter (lazy import) on a tiny dedicated canvas, disposed when the screen closes.
function createPreview(box) {
  let stop = false, cur = null, renderer = null, raf = 0;
  import('../../render/characters/index.js').then(({ createCharacter, animate }) => {
    if (stop) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    box.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    cam.position.set(0, 0.62, 4.3); cam.lookAt(0, 0.6, 0);
    let t = 0;
    const api = {
      set(i) { if (cur) { scene.remove(cur.root); cur.dispose(); } cur = createCharacter(i); cur.setFace('happy'); scene.add(cur.root); },
    };
    box._set = api.set; if (box._pending != null) api.set(box._pending);
    let last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; const dt = (now - last) / 1000; last = now; t += dt;
      const w = box.clientWidth, hh = box.clientHeight;
      if (w && (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio()) || hh !== box._h)) { renderer.setSize(w, hh, false); box._h = hh; cam.aspect = w / hh; cam.updateProjectionMatrix(); }
      if (cur) { cur.root.rotation.y = Math.sin(t * 0.7) * 0.9; animate(cur, {}, t); }
      renderer.render(scene, cam);
    };
    raf = requestAnimationFrame(loop);
  });
  return { set(i) { box._pending = i; if (box._set) box._set(i); }, dispose() { stop = true; cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } } };
}

export function locker({ progress, go }) {
  let preview = null;
  const sh = shell(S.menu.locker, { onBack: () => go('menu'), getXu: () => progress.getEffective().xu });
  const box = h('div'); box.style.cssText = 'height:min(34dvh,300px);min-height:150px;flex:none;border-radius:18px;background:linear-gradient(180deg,#eef6ff,#dfe9f2);box-shadow:inset 0 0 0 1px rgba(20,40,60,.06)';
  const list = h('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:10px';
  sh.body.append(box, list);
  let sel = progress.getEffective().look;
  const render = () => {
    const e = progress.getEffective(); list.innerHTML = '';
    if (preview) preview.set(sel);
    LOOKS.forEach((L, i) => {
      const owned = e.looks.includes(i), price = PROGRESS.lookCost[i];
      const row = h('div', 'card');
      row.appendChild(owned ? h('div', 'swatch', [L.hair.color, L.top.body, L.bottom.color].map((c) => `<i style="background:${c}"></i>`).join('')) : h('div', 'lockbox', lock()));
      row.appendChild(h('div', 'grow', `<div class="t">${T.looks[i]}</div>`));
      const eq = e.look === i;
      const b = h('button', 'btn mini', owned ? (eq ? T.equipped : T.equip) : `${fmt(price)} ${S.currency}`);
      if (owned && eq) b.classList.add('alt');
      if (!owned && e.xu < price) b.classList.add('dim');
      b.onclick = (ev) => { ev.stopPropagation(); if (owned) progress.selectLook(i); else if (!progress.buyLook(i)) return; sel = i; render(); sh.updateXu(); };
      row.onclick = () => { sel = i; if (preview) preview.set(i); };
      row.appendChild(b); list.appendChild(row);
    });
  };
  preview = createPreview(box); render();
  const obs = new MutationObserver(() => { if (!sh.el.isConnected) { preview.dispose(); obs.disconnect(); } });
  queueMicrotask(() => obs.observe(document.getElementById('ui') || document.body, { childList: true, subtree: true }));
  return sh.el;
}
