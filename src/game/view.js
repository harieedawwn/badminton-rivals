// three.js view of the rally: P02 characters + animation, shuttle + ground dot, blob shadows, landing ring,
// stamina arcs. Reads rally state; never writes it (animation never changes physics).
import * as THREE from 'three';
import { RING, STAMINA, CHAR } from '../config.js';
import { createCharacter, animate } from '../render/characters/index.js';
import { createShuttle, createBlobShadows } from '../render/props.js';
import { classifySwing } from './shots.js';

const LOOKS = [0, 3];
const SWING_ANIM = 0.35;      // s, visual swing length (player.swingAnim)

function ringMesh(inner, outer, color, opacity, segs = 64) {
  const geo = new THREE.RingGeometry(inner, outer, segs, 1);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.renderOrder = 2;
  return m;
}

export function createView(scene, rally) {
  const st = rally.state;
  const chars = LOOKS.map((look) => { const c = createCharacter(look); scene.add(c.root); return c; });
  const anim = [0, 1].map(() => ({ speed: 0, dirX: 0, dirZ: -1, brake: false, jump: null, jumpPhase: 0, swing: null, phase: 0 }));
  const landT = [9, 9], wasAir = [false, false];

  const shuttle = createShuttle();
  scene.add(shuttle.root, shuttle.dot);
  const blobs = createBlobShadows(2);
  scene.add(blobs);

  // Landing ring: unit ring scaled to the current radius; sweet spot as a soft inner disc.
  const ring = ringMesh(0.92, 1, '#ffffff', 0.85);
  const sweet = new THREE.Mesh(new THREE.CircleGeometry(RING.sweetR, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.35, depthWrite: false }));
  ring.add(sweet); ring.position.y = 0.015; scene.add(ring);

  // Stamina arc around the feet: drawRange shows the fraction (green → amber → red).
  const SEG = 48;
  const arcs = [0, 1].map(() => {
    const a = ringMesh(0.36, 0.43, '#4fd17a', 0.9, SEG);
    a.position.y = 0.013; a.rotation.y = Math.PI / 2; scene.add(a); return a;
  });
  const cGreen = new THREE.Color('#4fd17a'), cAmber = new THREE.Color('#f2b632'), cRed = new THREE.Color('#e5483f');
  const lastSt = [-1, -1];
  let clock = 0, lastPointWinner = -1;

  function sync(dt = 1 / 60) {
    clock += dt;
    if (st.phase === 'point' || st.phase === 'over') lastPointWinner = st.lastPointSide ?? -1; else lastPointWinner = -1;
    for (let i = 0; i < 2; i++) {
      const p = st.players[i], c = chars[i], a = anim[i];
      c.root.position.set(p.x, p.y, p.z);
      c.root.rotation.y = i === 0 ? 0 : Math.PI;           // forward = −z in character space: face the net
      const m = p.mover, flip = i === 0 ? 1 : -1;          // world → character space
      a.speed = m.speed; a.dirX = m.dirX * flip; a.dirZ = m.dirZ * flip; a.brake = !!m.braking && m.speed > 0.2;
      const air = !p.grounded;
      if (wasAir[i] && !air) landT[i] = 0;
      wasAir[i] = air; landT[i] += dt;
      if (air) { a.jump = p.vy > 0 && p.jumpT < 0.25 ? 'hold' : 'up'; a.jumpPhase = Math.min(1, p.jumpT / 0.45); }
      else if (landT[i] < 0.2) { a.jump = 'land'; a.jumpPhase = landT[i] / 0.2; }
      else a.jump = null;
      if (p.swingAnim > 0) {
        let k = p.lastSwingKind || (p.swingVec ? classifySwing(p.swingVec.x, p.swingVec.y, CHAR.baseContactH + p.y) : 'drop');
        if (k.startsWith('serve')) k = 'serve';
        a.swing = k; a.phase = 1 - p.swingAnim / SWING_ANIM;
      } else a.swing = null;
      animate(c, a, clock);
      // faces: happy on a won point, focused in a jump smash, tense when tired
      const frac = m.stamina / STAMINA.max;
      c.setFace(lastPointWinner === i ? 'happy' : (air && a.swing === 'smash') ? 'focused' : frac < STAMINA.lowFrac ? 'tense' : 'normal');
      blobs.setShadow(i, p.x, p.z, 0.75, p.y);
      const key = Math.round(frac * SEG), arc = arcs[i];
      arc.position.set(p.x, 0.013, p.z);
      if (key !== lastSt[i]) {
        lastSt[i] = key;
        arc.geometry.setDrawRange(0, key * 6);
        arc.material.color.copy(frac > 0.5 ? cGreen : frac > STAMINA.lowFrac ? cAmber : cRed);
      }
      arc.visible = i === 0 || frac < 0.999;
    }
    shuttle.setPosition(st.shuttle[0], st.shuttle[1], st.shuttle[2]);
    if (st.phase === 'flight' && st.traj) {
      // orient along the velocity from the precomputed trajectory (no re-simulation)
      const ahead = rally.sampleAhead(1 / 60);
      shuttle.orient(ahead[0] - st.shuttle[0], ahead[1] - st.shuttle[1], ahead[2] - st.shuttle[2]);
    } else shuttle.orient(0, -1, 0);
    ring.visible = st.ring.visible && st.phase === 'flight';
    if (ring.visible) {
      ring.position.x = st.ring.x; ring.position.z = st.ring.z;
      ring.scale.setScalar(st.ring.r);
      sweet.scale.setScalar(1 / st.ring.r);      // sweet spot keeps its real radius
    }
  }
  return { sync, chars };
}
