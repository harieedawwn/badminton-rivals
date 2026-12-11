// createCharacter(lookIndex) -> {root, joints, setFace, setTint, setRacketScale, setFlatten, ...}
// Forward = -z (near player faces the net with rotation 0), right hand = +x. Height 1.15 m (DESIGN.md ruler).
// 8 meshes: head, face, torso(+bottoms), armL, armR, legL, legR, racket. Rigid joints, no skinning.
import * as THREE from 'three';
import { matcapMaterial } from '../matcap.js';
import { createRacketGeometry } from '../props.js';
import { LOOKS } from './looks.js';
import { part, limb, sphere, merge, rng, rad } from './kit.js';

export const FACES = ['normal', 'focused', 'happy', 'tense'];
const HIP_Y = 0.44, NECK_Y = 0.70, HEAD_C = 0.245, SH_X = 0.18, SH_Y = 0.64, LEG_X = 0.085;
const HAND = [0, -0.28, -0.075];
const TAU = Math.PI * 2;

let faceTex = null;
function getFaceTextures() {
  if (faceTex) return faceTex;
  faceTex = {};
  if (typeof document === 'undefined') return faceTex;
  const loader = new THREE.TextureLoader(), base = import.meta.env?.BASE_URL ?? './';
  for (const n of FACES) {
    const t = loader.load(`${base}faces/face_${n}.png`);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; faceTex[n] = t;
  }
  return faceTex;
}
// face shell: partial sphere on the head front (phi 110°, theta 58°..158°)
let shellGeo = null;
function faceShell() {
  return shellGeo || (shellGeo = new THREE.SphereGeometry(0.2 * 1.004, 28, 20, rad(270 - 55), rad(110), rad(58), rad(100)));
}

// ---- hair / accessories (head-centre coords; later shifted to the head joint) ----
function buildHead(L) {
  const P = [], h = L.hair, hc = h.color, skin = L.skin;
  part(P, sphere(0.2, 32, 24), { scale: [1, 1, 0.97], color: skin });
  for (const sx of [-1, 1]) part(P, sphere(0.034, 12, 8), { at: [sx * 0.196, -0.01, 0.0], scale: [0.6, 1, 0.8], color: skin });
  const cap = (r, th, phi0 = 0, phiLen = TAU, color = hc, sc = [1, 1, 1]) =>
    part(P, sphere(r, 32, 20, phi0, phiLen, 0, rad(th)), { scale: sc, color });
  const back = (r, th, color = hc, sc) => cap(r, th, rad(325), rad(250), color, sc);   // everything except the front sector
  const st = h.style;
  if (st === 'spiky') {
    cap(0.207, 58); back(0.2065, 104);
    const R = rng(7);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3, th = rad(24 + (i % 3) * 14);
      if (Math.sin(a) < -0.55 && th > rad(40)) continue;
      const d = new THREE.Vector3(Math.cos(a) * Math.sin(th), Math.cos(th), Math.sin(a) * Math.sin(th));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), e = new THREE.Euler().setFromQuaternion(q);
      part(P, new THREE.ConeGeometry(0.05, 0.12 + R() * 0.03, 10), { at: d.clone().multiplyScalar(0.2).toArray(), rot: [e.x, e.y, e.z], color: hc });
    }
    // fringe spikes over the forehead
    for (const [x, z] of [[-0.09, -0.17], [0, -0.19], [0.09, -0.17]]) part(P, new THREE.ConeGeometry(0.04, 0.09, 10), { at: [x, 0.115, z], rot: [-1.0, 0, -x * 4], color: hc });
  } else if (st === 'ponytail') {
    cap(0.207, 62); back(0.2065, 104);
    part(P, sphere(0.2085, 28, 16, rad(215), rad(55), 0, rad(78)), { color: hc });            // side bangs
    part(P, sphere(0.062, 16, 12), { at: [0, 0.13, 0.2], color: hc });
    limb(P, [0, 0.12, 0.22], [0, -0.07, 0.29], 0.055, 0.04, hc);
    part(P, new THREE.TorusGeometry(0.055, 0.014, 8, 16), { at: [0, 0.125, 0.205], rot: [Math.PI / 2 - 0.45, 0, 0], color: h.tie });
  } else if (st === 'short') {
    cap(0.207, 64); back(0.2065, 108);
    part(P, new THREE.BoxGeometry(0.1, 0.03, 0.05), { at: [-0.06, 0.1, -0.175], rot: [-0.55, 0, 0.35], color: hc });
  } else if (st === 'bob') {
    back(0.215, 126, hc, [1, 1, 0.98]); cap(0.208, 62);
    part(P, sphere(0.212, 28, 16, rad(215), rad(110), rad(40), rad(46)), { color: hc });        // fringe
  } else if (st === 'curly') {
    cap(0.198, 58); back(0.198, 102);
    const R = rng(11);
    const n = 52;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 1.15, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (z < -0.45 && y < 0.55) continue;                                                      // keep the face open
      part(P, sphere(0.046 + R() * 0.012, 10, 8), { at: [x * 0.2, y * 0.2, z * 0.2], color: hc });
    }
  } else if (st === 'bun') {
    cap(0.207, 64); back(0.2065, 106);
    part(P, sphere(0.078, 20, 14), { at: [0, -0.01, 0.2], color: hc });
    part(P, new THREE.BoxGeometry(0.05, 0.016, 0.016), { at: [0.145, 0.105, -0.115], rot: [0, 0.6, 0.5], color: h.clip });
  }
  if (L.cap) {                                                                                    // red cap worn backwards
    cap(0.222, 60, 0, TAU, L.cap); back(0.2225, 84, L.cap);
    part(P, new THREE.BoxGeometry(0.17, 0.012, 0.1), { at: [0, 0.01, 0.27], rot: [0.18, 0, 0], color: L.cap });
  }
  if (L.headband) part(P, new THREE.CylinderGeometry(0.2, 0.2, 0.042, 32, 1, true), { at: [0, 0.078, 0.004], rot: [-0.18, 0, 0], color: L.headband });
  if (L.glasses) {
    for (const sx of [-1, 1]) part(P, new THREE.TorusGeometry(0.047, 0.0075, 8, 24), { at: [sx * 0.078, -0.03, -0.183], rot: [0.05, sx * 0.25, 0], color: L.glasses });
    part(P, new THREE.BoxGeometry(0.04, 0.008, 0.008), { at: [0, -0.012, -0.196], color: L.glasses });
  }
  const g = merge(P); g.translate(0, HEAD_C, 0); return g;
}

function topColor(L) {
  const t = L.top, bot = L.bottom.color, skin = L.skin;
  return (x, y, z) => {
    if (y > 0.715) return skin;                                   // neck
    if (y < 0.462) return bot;                                    // shorts / skirt base
    const ax = Math.abs(x);
    switch (t.kind) {
      case 'raglan': {
        if (ax > 0.05 + (0.71 - y) * 0.75) return t.sleeve;
        if (t.band && Math.abs((y - 0.52) + 0.7 * x) < 0.03) return t.band;
        return t.body;
      }
      case 'polo': return y > 0.672 && ax < 0.11 && z < 0.02 ? t.collar : (y > 0.69 ? t.collar : t.body);
      case 'tank':
        if (y > 0.655 && ax > 0.085) return skin;
        return ax > 0.105 ? t.panel : t.body;
      case 'yoke': return y > 0.625 ? t.yoke : t.body;
    }
    return t.body;
  };
}
function buildTorso(L) {
  const P = [], B = L.bottom;
  const prof = [[0.001, 0.30], [0.12, 0.305], [0.142, 0.38], [0.138, 0.46], [0.128, 0.53], [0.15, 0.61], [0.152, 0.665], [0.1, 0.705], [0.05, 0.722], [0.001, 0.724]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const curve = new THREE.SplineCurve(prof).getPoints(40);
  let hemI = 0; curve.forEach((v, i) => { if (Math.abs(v.y - 0.462) < Math.abs(curve[hemI].y - 0.462)) hemI = i; }); curve[hemI].y = 0.462;
  part(P, new THREE.LatheGeometry(curve.map((v) => new THREE.Vector2(Math.max(0.001, v.x), v.y)), 40), { scale: [1.08, 1, 0.74], color: topColor(L) });
  part(P, new THREE.CylinderGeometry(0.042, 0.048, 0.07, 14), { at: [0, 0.725, 0], color: L.skin });
  if (B.kind === 'skirt') {                                                                          // pleated skirt, a flared lathe
    const g = new THREE.LatheGeometry([new THREE.Vector2(0.125, 0.5), new THREE.Vector2(0.16, 0.42), new THREE.Vector2(0.205, 0.325)], 36, 0, TAU);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.045 * Math.cos(a * 12) * (0.4 + (0.5 - p.getY(i)) * 2);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    part(P, g, { scale: [1, 1, 0.9], color: B.color });
  }
  const g = merge(P); g.translate(0, -HIP_Y, 0); return g;
}
function buildArm(L) {
  const P = [], t = L.top, skin = L.skin;
  const sleeve = t.kind === 'raglan' ? t.sleeve : t.kind === 'tank' ? null : t.body;
  const col = (x, y) => (y > -0.115 && sleeve ? sleeve : (L.wrist && y < -0.2 && y > -0.235 ? L.wrist : skin));
  limb(P, [0, 0.015, 0], [0, -0.13, -0.012], 0.047, 0.042, (x, y, z) => col(x, y));
  limb(P, [0, -0.13, -0.012], [0, -0.255, -0.06], 0.04, 0.036, (x, y, z) => col(x, y));
  part(P, sphere(0.048, 16, 12), { at: HAND, color: skin });
  return merge(P);
}
function buildLeg(L) {
  const P = [], B = L.bottom, skin = L.skin, short = B.kind === 'shorts';
  const col = (x, y, z) => {
    if (y < -0.425) return L.shoes[1];
    if (y < -0.345) return L.sock;
    if (short && y > -0.115) return B.color;
    return skin;
  };
  limb(P, [0, -0.01, 0], [0, -0.335, 0], 0.067, 0.049, col);
  part(P, sphere(0.048, 14, 10), { at: [0, -0.355, 0], scale: [1, 1.5, 1], color: L.sock });
  part(P, sphere(0.06, 18, 12), { at: [0, -0.405, -0.03], scale: [1, 0.55, 1.65], color: (x, y) => (y < -0.425 ? L.shoes[1] : L.shoes[0]) });
  const g = merge(P); return g;
}

const _geo = new Map();
const keyed = (k, f) => _geo.get(k) || (_geo.set(k, f()), _geo.get(k));

export function createCharacter(lookIndex = 0) {
  const L = LOOKS[((lookIndex % LOOKS.length) + LOOKS.length) % LOOKS.length], mat = matcapMaterial();
  const root = new THREE.Group(); root.name = 'character';
  const inner = new THREE.Group(); root.add(inner);                      // flatten scales this
  const J = {};
  const joint = (name, parent, x, y, z) => { const o = new THREE.Group(); o.name = name; o.position.set(x, y, z); parent.add(o); J[name] = o; return o; };
  joint('hips', inner, 0, HIP_Y, 0); joint('spine', J.hips, 0, 0, 0);
  joint('head', J.spine, 0, NECK_Y - HIP_Y, 0);
  joint('shoulderL', J.spine, -SH_X, SH_Y - HIP_Y, 0); joint('shoulderR', J.spine, SH_X, SH_Y - HIP_Y, 0);
  joint('hand', J.shoulderR, ...HAND);
  joint('legL', J.hips, -LEG_X, 0, 0); joint('legR', J.hips, LEG_X, 0, 0);
  for (const k of Object.keys(J)) J[k].userData.rest = J[k].position.clone();

  const mesh = (name, geo, m, parent) => { const o = new THREE.Mesh(geo, m); o.name = name; o.matrixAutoUpdate = true; parent.add(o); return o; };
  const geos = {
    head: buildHead(L), torso: buildTorso(L), arm: buildArm(L), leg: buildLeg(L),
  };
  const meshes = {
    head: mesh('head', geos.head, mat, J.head),
    torso: mesh('torso', geos.torso, mat, J.spine),
    armL: mesh('armL', geos.arm, mat, J.shoulderL),
    armR: mesh('armR', geos.arm, mat, J.shoulderR),
    legL: mesh('legL', geos.leg, mat, J.legL),
    legR: mesh('legR', geos.leg, mat, J.legR),
  };
  meshes.head.position.y = HEAD_C - HEAD_C;                               // geometry already shifted
  // head geometry is built around the head centre already translated by HEAD_C in world-from-neck coords
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  const face = mesh('face', faceShell(), faceMat, J.head); face.position.y = HEAD_C; face.renderOrder = 2;
  const racket = mesh('racket', keyed('racket', createRacketGeometry), mat, J.hand); racket.position.y = -0.065;
  // armL joint: left arm geometry mirrors nothing (symmetric), keep as is.

  // original vertex colours for setTint
  const origCol = new Map();
  for (const m of [meshes.head, meshes.torso, meshes.armL, meshes.armR, meshes.legL, meshes.legR]) {
    m.geometry = m.geometry; origCol.set(m, m.geometry.attributes.color.array.slice());
  }
  // armL and armR share one geometry; tint rewrites that shared array once
  const api = {
    root, joints: J, meshes, look: L, lookIndex, face, racket,
    anim: { phase: 0, t: null },
    drawCalls: 8,
    setFace(name) {
      const t = getFaceTextures()[name]; if (!t) return;
      if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; }
      api.faceName = name;
    },
    // tint: null = original colours; otherwise colours lerp toward it (Robot = white)
    setTint(color, amount = 0.88) {
      const c = color == null ? null : new THREE.Color(color);
      for (const [m, orig] of origCol) {
        const arr = m.geometry.attributes.color.array;
        if (!c) arr.set(orig);
        else for (let i = 0; i < arr.length; i += 3) {
          const lum = (orig[i] * 0.3 + orig[i + 1] * 0.55 + orig[i + 2] * 0.15);
          arr[i] = c.r * (0.62 + 0.38 * lum) * amount + orig[i] * (1 - amount);
          arr[i + 1] = c.g * (0.62 + 0.38 * lum) * amount + orig[i + 1] * (1 - amount);
          arr[i + 2] = c.b * (0.62 + 0.38 * lum) * amount + orig[i + 2] * (1 - amount);
        }
        m.geometry.attributes.color.needsUpdate = true;
      }
    },
    setRacketScale(s) { racket.scale.setScalar(s); },
    setFlatten(on) { inner.scale.z = on ? 0.05 : 1; },
    dispose() { for (const g of Object.values(geos)) g.dispose(); faceMat.dispose(); },
  };
  api.setFace('normal');
  return api;
}
export { animate } from './animate.js';
