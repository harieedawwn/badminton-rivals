// Skill VFX. Reads rally + skills state, never writes game state (animation never changes physics).
// Everything pooled; idle effects are invisible (0 draw calls). docs/spec/perf.md budgets.
import * as THREE from 'three';
import { COURT, COURT_HALF_LEN, SKILLS } from '../../config.js';
import { createParticles, createTrail, glowSprite } from './pools.js';
import { chevronChain, glassPane, createShards } from './glass.js';
import { createSkillTitle } from './skillTitle.js';
import { createRng } from '../../game/rng.js';

const VD = SKILLS.void;

function voidCourtTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d'), m = W / (2 * VD.halfLen), lw = 3;
  g.fillStyle = '#2f9e78'; g.fillRect(0, 0, W, W);
  g.strokeStyle = '#f4f7f2'; g.lineWidth = lw;
  const X = (x) => W / 2 + x * m, Z = (z) => W / 2 + z * m, sw = COURT.singlesHalfWidth, ss = COURT.shortService;
  g.strokeRect(lw / 2, lw / 2, W - lw, W - lw);
  g.beginPath();
  for (const x of [-sw, sw]) { g.moveTo(X(x), 0); g.lineTo(X(x), W); }
  for (const z of [-ss, ss]) { g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); }
  g.moveTo(W / 2, 0); g.lineTo(W / 2, Z(-ss)); g.moveTo(W / 2, Z(ss)); g.lineTo(W / 2, W);
  g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function createVfx(stage, { chars, rally, skills, particles = 1, ui = null }) {
  const title = createSkillTitle(ui);
  const scene = stage.scene, cam = stage.camera, st = rally.state;
  const root = new THREE.Group(); root.name = 'vfx'; scene.add(root);
  const fire = createParticles(Math.round(96 * particles));
  const trail = createTrail(22, 0.16);
  root.add(fire.obj, trail.obj);
  const blinks = [0, 1, 2, 3].map(() => { const s = glowSprite('#bfe6ff'); root.add(s); return { s, t: 0 }; });
  const ghosts = [0, 1].map(() => { const s = glowSprite('#c7b3ea', 0.55); s.scale.set(0.9, 1.4, 1); root.add(s); return s; });
  const chevrons = [0, 1].map(() => { const m = chevronChain(); root.add(m); return m; });
  const panes = [0, 1].map(() => { const m = glassPane(); root.add(m); return m; });
  const shards = createShards(); root.add(shards.obj);
  const rnd = createRng(99).next;
  // Void: black hard cut + the square court mat
  const vtex = voidCourtTexture();
  const voidMat = new THREE.Mesh(new THREE.PlaneGeometry(VD.halfLen * 2, VD.halfLen * 2), new THREE.MeshBasicMaterial({ map: vtex, color: vtex ? '#ffffff' : '#2f9e78' }));
  voidMat.rotation.x = -Math.PI / 2; voidMat.position.y = 0.007; voidMat.visible = false; root.add(voidMat);
  const black = new THREE.Color('#05060a');
  let savedBg = null, voidShown = false, morph = 0;
  // knocked racket: a clone mesh that flies away
  const flying = [0, 1].map((i) => { const r = chars[i].racket, m = new THREE.Mesh(r.geometry, r.material); m.visible = false; root.add(m); return { m, t: 0, v: new THREE.Vector3(), w: 0 }; });

  const look = [0, 1].map(() => ({ tint: false, racket: 1, scale: 1, frozen: false }));
  const v = new THREE.Vector3();
  let lastShot = null, clock = 0;

  function blink(x, z) {
    const b = blinks.find((k) => k.t <= 0) || blinks[0];
    b.t = 0.28; b.s.position.set(x, 0.6, z); b.s.visible = true;
  }
  function knocked(side) {
    const f = flying[side], r = chars[side].racket;
    r.getWorldPosition(f.m.position); r.getWorldQuaternion(f.m.quaternion);
    f.m.scale.copy(r.scale);
    const away = side === 0 ? 1 : -1;
    f.v.set((rnd() - 0.5) * 2.5, 4.2, away * 2.2); f.w = 14 + rnd() * 6; f.t = 1.1; f.m.visible = true;
    r.visible = false;
  }
  function setVoid(on) {
    if (on === voidShown) return;
    voidShown = on;
    if (stage.arena) { stage.arena.world.visible = !on; stage.arena.mat.visible = !on; }
    if (on) { savedBg = scene.background; scene.background = black; morph = 0; } else scene.background = savedBg;
    voidMat.visible = on;
  }

  function sync(dt) {
    clock += dt;
    // one-shot events
    if (skills) {
      for (const e of skills.fxQ) {
        if (e.type === 'flash') { blink(e.from[0], e.from[1]); blink(e.to[0], e.to[1]); }
        else if (e.type === 'title') { if (title) title.show(e.id, e.tier); }
        else if (e.type === 'shatter') { const p = st.players[e.side]; shards.burst(p.x, p.z, rnd); }
      }
      skills.fxQ.length = 0;
    }
    for (const b of blinks) {
      if (b.t <= 0) continue;
      b.t -= dt; const k = Math.max(0, b.t / 0.28);
      b.s.scale.setScalar(0.4 + 1.6 * (1 - k)); b.s.material.opacity = k; if (b.t <= 0) b.s.visible = false;
    }
    for (let i = 0; i < 2; i++) {
      const f = flying[i], c = chars[i], p = st.players[i];
      if (f.t > 0) {
        f.t -= dt; f.v.y -= 9.8 * dt; f.m.position.addScaledVector(f.v, dt);
        if (f.m.position.y < 0.02) { f.m.position.y = 0.02; f.v.set(f.v.x * 0.4, Math.abs(f.v.y) * 0.25, f.v.z * 0.4); f.w *= 0.5; }
        f.m.rotateZ(f.w * dt); f.m.rotateX(f.w * 0.4 * dt);
        if (f.t <= 0) f.m.visible = false;
      }
      if (!p.knocked && !c.racket.visible) c.racket.visible = true;
    }

    const S = skills ? skills.slots : null;
    for (let i = 0; i < 2; i++) {
      const c = chars[i], p = st.players[i], s = S && S[i], L = look[i];
      const on = s && s.activeT > 0, id = s && s.id;
      // Robot: white/grey material look
      const tint = !!(on && id === 'robot');
      if (tint !== L.tint) { L.tint = tint; c.setTint(tint ? SKILLS.robot.tint : null); }
      // giant racket / Void scale
      const rs = on && id === 'giant' ? SKILLS.giant.racketScale : 1;
      if (rs !== L.racket) { L.racket = rs; c.setRacketScale(rs); }
      const sc = on && id === 'void' ? VD.scale : 1;
      L.scale += (sc - L.scale) * Math.min(1, dt * 10);
      if (Math.abs(L.scale - sc) < 0.002) L.scale = sc;
      c.root.scale.setScalar(L.scale);
      // freeze: flattened inside a glass pane, face stays normal, no input (manager)
      const inner = c.root.children[0];
      if (p.frozen !== L.frozen) { L.frozen = p.frozen; inner.scale.z = p.frozen ? SKILLS.chant.flatZ : 1; panes[i].visible = p.frozen; }
      if (p.frozen) { c.setFace('normal'); panes[i].position.set(p.x, 0.76, p.z); }
      // Ảo ảnh: lagging lilac afterimage
      const g = ghosts[i];
      g.visible = !!(on && id === 'mirage');
      if (g.visible) {
        g.position.x += (p.x - g.position.x) * Math.min(1, dt * 6); g.position.z += (p.z - g.position.z) * Math.min(1, dt * 6);
        g.position.y = 0.62 + p.y; g.material.opacity = 0.35 + 0.15 * Math.sin(clock * 9);
      } else g.position.set(p.x, 0.6, p.z);
      // Cầu lửa tell / armed: fire on the racket head
      if (s && id === 'fire' && s.armed && c.racket.visible) {
        c.racket.localToWorld(v.set(0, 0.43 * 1, 0));
        for (let n = 0; n < 3; n++) fire.emit(v.x + (rnd() - 0.5) * 0.12, v.y + (rnd() - 0.5) * 0.12, v.z + (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.4, 0.4 + rnd() * 0.5, (rnd() - 0.5) * 0.4, 0.3 + rnd() * 0.2, 1, 0.38, 0.06);
      }
    }
    // shot trails: wind (white-cyan ribbon), fire (orange ribbon + particles)
    const sh = st.phase === 'flight' ? st.shot : null, fl = sh && sh.flags;
    if (sh !== lastShot) { lastShot = sh; trail.reset(); if (fl) trail.color(fl.fire ? 1 : 0.75, fl.fire ? 0.28 : 0.95, fl.fire ? 0.04 : 1); }
    if (fl && (fl.wind || fl.fire)) {
      trail.push(st.shuttle[0], st.shuttle[1], st.shuttle[2], cam.position);
      if (fl.fire) for (let n = 0; n < 3; n++) fire.emit(st.shuttle[0] + (rnd() - 0.5) * 0.15, st.shuttle[1] + (rnd() - 0.5) * 0.15, st.shuttle[2] + (rnd() - 0.5) * 0.15, (rnd() - 0.5) * 0.6, rnd() * 0.6, (rnd() - 0.5) * 0.6, 0.25 + rnd() * 0.2, 1, 0.34, 0.05);
    } else if (trail.obj.visible) trail.reset();
    fire.update(dt);
    shards.update(dt);
    // chant chevrons at both players' feet, pointing the one direction
    const ch = skills && skills.chant;
    for (let i = 0; i < 2; i++) {
      const m = chevrons[i];
      m.visible = !!(ch && ch.on);
      if (!m.visible) continue;
      const p = st.players[i];
      m.position.set(p.x, 0.06 + 0.03 * Math.sin(clock * 12), p.z); m.rotation.y = -ch.ang;
      m.material.opacity = 0.75 + 0.25 * Math.sin(clock * 18);
    }
    // Void
    const w = skills && skills.world;
    setVoid(!!(w && w.court));
    if (voidShown) {
      morph = Math.min(1, morph + dt / VD.morph);
      const e = morph * morph * (3 - 2 * morph), from = COURT_HALF_LEN / VD.halfLen;
      voidMat.scale.set(1, from + (1 - from) * e, 1);
    }
  }

  return {
    sync, knocked,
    dispose() { title.dispose(); setVoid(false); scene.remove(root); for (let i = 0; i < 2; i++) { chars[i].setTint(null); chars[i].setRacketScale(1); chars[i].root.scale.setScalar(1); chars[i].root.children[0].scale.z = 1; } },
  };
}
