// three.js view of the rally: players (P02 characters when present, else placeholder capsules),
// shuttle + ground dot, landing ring, stamina arcs. Reads rally state; never writes it.
import * as THREE from 'three';
import { RING, SHUTTLE, STAMINA, CHAR } from '../config.js';

// P02's characters are picked up automatically once merged (src/render/characters/index.js).
const charMods = import.meta.glob('../render/characters/index.js', { eager: true });
const charMod = Object.values(charMods)[0];

const LOOKS = [0, 3];
const CAPSULE_COL = ['#f27a2a', '#4a86c9'];

function placeholder(side) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: CAPSULE_COL[side] });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, CHAR.height - 0.6, 4, 12), mat);
  body.position.y = (CHAR.height - 0.2) / 2 + 0.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshLambertMaterial({ color: '#f6d2b8' }));
  head.position.y = 0.95;
  const racket = new THREE.Group();
  const rk = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 18), new THREE.MeshLambertMaterial({ color: '#2bb3c9' }));
  rk.position.y = 0.42; racket.add(rk);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), rk.material);
  handle.position.y = 0.15; racket.add(handle);
  racket.position.set(0.25, 0.55, 0);
  g.add(body, head, racket);
  return { root: g, racket };
}

function makeShuttle() {
  const g = new THREE.Group();
  const s = SHUTTLE.visualScale;
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.033 * s, 0.07 * s, 10, 1, true), new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
  skirt.rotation.x = Math.PI; skirt.position.y = 0.035 * s;  // narrow end at the cork
  const cork = new THREE.Mesh(new THREE.SphereGeometry(0.0135 * s, 10, 8), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  cork.position.y = -0.002 * s;
  g.add(skirt, cork);
  return g;
}

function ringMesh(inner, outer, color, opacity, segs = 64) {
  const geo = new THREE.RingGeometry(inner, outer, segs, 1);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.renderOrder = 2;
  return m;
}

export function createView(scene, rally) {
  const st = rally.state;
  const players = [0, 1].map((side) => {
    if (charMod?.createCharacter) {
      const c = charMod.createCharacter(LOOKS[side]);
      return { root: c.root, char: c, racket: null };
    }
    return placeholder(side);
  });
  players.forEach((p) => scene.add(p.root));

  const shuttle = makeShuttle(); scene.add(shuttle);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1d3b33', transparent: true, opacity: 0.35, depthWrite: false }));
  dot.position.y = 0.012; scene.add(dot);

  // Landing ring: unit ring scaled to the current radius; sweet spot as a soft inner disc.
  const ring = ringMesh(0.92, 1, '#ffffff', 0.85);
  const sweet = new THREE.Mesh(new THREE.CircleGeometry(RING.sweetR, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.35, depthWrite: false }));
  ring.add(sweet); ring.position.y = 0.015; scene.add(ring);
  sweet.scale.setScalar(1);

  // Stamina arc around the feet: drawRange shows the fraction (green → amber → red).
  const SEG = 48;
  const arcs = [0, 1].map(() => {
    const a = ringMesh(0.36, 0.43, '#4fd17a', 0.9, SEG);
    a.position.y = 0.013; a.rotation.y = Math.PI / 2; scene.add(a); return a;
  });
  const cGreen = new THREE.Color('#4fd17a'), cAmber = new THREE.Color('#f2b632'), cRed = new THREE.Color('#e5483f');

  const yAxis = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  let lastSt = [-1, -1];

  function sync() {
    for (let i = 0; i < 2; i++) {
      const p = st.players[i], v = players[i];
      v.root.position.set(p.x, p.y, p.z);
      // face the net, lean into the run direction a little
      v.root.rotation.y = i === 0 ? Math.PI : 0;     // face the net
      if (v.racket) v.racket.rotation.x = p.swingAnim > 0 ? -Math.sin((1 - p.swingAnim / 0.35) * Math.PI) * 1.6 : 0;
      const frac = p.mover.stamina / STAMINA.max;
      const key = Math.round(frac * SEG);
      const arc = arcs[i];
      arc.position.set(p.x, 0.013, p.z);
      if (key !== lastSt[i]) {
        lastSt[i] = key;
        arc.geometry.setDrawRange(0, key * 6);
        arc.material.color.copy(frac > 0.5 ? cGreen : frac > STAMINA.lowFrac ? cAmber : cRed);
      }
      arc.visible = i === 0 || frac < 0.999;
    }
    shuttle.position.set(st.shuttle[0], st.shuttle[1], st.shuttle[2]);
    if (st.phase === 'flight' && st.traj) {
      // point the cork along the velocity (from the precomputed trajectory, no re-simulation)
      const ahead = rally.sampleAhead(1 / 60);
      tmp.set(ahead[0] - st.shuttle[0], ahead[1] - st.shuttle[1], ahead[2] - st.shuttle[2]);
      if (tmp.lengthSq() > 1e-8) shuttle.quaternion.setFromUnitVectors(yAxis, tmp.normalize().negate());
    } else shuttle.quaternion.identity();
    dot.position.x = st.shuttle[0]; dot.position.z = st.shuttle[2];
    ring.visible = st.ring.visible && st.phase === 'flight';
    if (ring.visible) {
      ring.position.x = st.ring.x; ring.position.z = st.ring.z;
      ring.scale.setScalar(st.ring.r);
      sweet.scale.setScalar(1 / st.ring.r);
    }
  }
  return { sync, players };
}
