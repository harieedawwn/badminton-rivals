// createCharacter(lookIndex) -> {root, joints, meshes, setFace, setTint, setRacketScale, setFlatten, ...}
// Forward = -z (near player faces the net with rotation 0), right hand = +x. Height 1.15 m (DESIGN.md ruler).
// docs/spec/upgrade2.md §1: one SkinnedMesh (body + garments, smooth weights), one rigid head mesh
// (head + hair + accessories) on the head bone, face decal shell, racket → 4 draw calls, Toon shaded.
import * as THREE from 'three';
import { toonMaterial, setToonTint, propMaterial } from '../toon.js';
import { createRacketGeometry } from '../props.js';
import { LOOKS } from './looks.js';
import { Pieces, rad } from './kit.js';
import { RIG, BONES, weights, buildBody } from './body.js';
import { buildHead } from './hair.js';

export const FACES = ['normal', 'focused', 'happy', 'tense'];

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
const faceShell = () => shellGeo || (shellGeo = new THREE.SphereGeometry(0.2 * 1.004, 18, 12, rad(270 - 55), rad(110), rad(58), rad(100)));

// bone tree: [name, parent, x, y, z] (offsets from the parent, bind pose)
const TREE = [
  ['hips', null, 0, RIG.hipY, 0], ['spine', 'hips', 0, RIG.spineY - RIG.hipY, 0], ['chest', 'spine', 0, RIG.chestY - RIG.spineY, 0],
  ['neck', 'chest', 0, RIG.neckY - RIG.chestY, 0], ['head', 'neck', 0, RIG.headY - RIG.neckY, 0],
  ['clavL', 'chest', -0.06, RIG.shY - RIG.chestY, 0], ['shoulderL', 'clavL', -(RIG.shX - 0.06), 0, 0], ['elbowL', 'shoulderL', 0, -RIG.elbow, 0], ['handL', 'elbowL', 0, -(RIG.wrist - RIG.elbow), 0],
  ['clavR', 'chest', 0.06, RIG.shY - RIG.chestY, 0], ['shoulderR', 'clavR', RIG.shX - 0.06, 0, 0], ['elbowR', 'shoulderR', 0, -RIG.elbow, 0], ['hand', 'elbowR', 0, -(RIG.wrist - RIG.elbow), 0],
  ['racket', 'hand', 0, -0.03, 0],
  ['legL', 'hips', -RIG.legX, 0, 0], ['kneeL', 'legL', 0, RIG.kneeY - RIG.hipY, 0], ['footL', 'kneeL', 0, RIG.ankleY - RIG.kneeY, 0],
  ['legR', 'hips', RIG.legX, 0, 0], ['kneeR', 'legR', 0, RIG.kneeY - RIG.hipY, 0], ['footR', 'kneeR', 0, RIG.ankleY - RIG.kneeY, 0],
];

const _geo = new Map();
const keyed = (k, f) => _geo.get(k) || (_geo.set(k, f()), _geo.get(k));
function bodyGeometry(i) { return keyed('body' + i, () => { const P = new Pieces(); buildBody(P, LOOKS[i]); return P.build(weights); }); }
function headGeometry(i) { return keyed('head' + i, () => { const P = new Pieces(); buildHead(P, LOOKS[i]); return P.build(); }); }
export const triangles = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function createCharacter(lookIndex = 0) {
  const li = ((lookIndex % LOOKS.length) + LOOKS.length) % LOOKS.length, L = LOOKS[li];
  const root = new THREE.Group(); root.name = 'character';
  const inner = new THREE.Group(); root.add(inner);                      // flatten scales this
  const J = {};
  for (const [n, par, x, y, z] of TREE) {
    const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z);
    (par ? J[par] : inner).add(b); J[n] = b;
  }
  for (const k of Object.keys(J)) J[k].userData.rest = J[k].position.clone();
  inner.updateMatrixWorld(true);

  const mat = toonMaterial();                                            // per character (tint uniform)
  const body = new THREE.SkinnedMesh(bodyGeometry(li), mat);
  body.name = 'body'; body.frustumCulled = false;
  inner.add(body);
  body.bind(new THREE.Skeleton(BONES.map((n) => J[n])));
  const head = new THREE.Mesh(headGeometry(li), mat); head.name = 'head';
  head.position.y = RIG.headC - RIG.headY; J.head.add(head);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  const face = new THREE.Mesh(faceShell(), faceMat); face.name = 'face'; face.position.y = RIG.headC - RIG.headY; face.renderOrder = 2; J.head.add(face);
  const racket = new THREE.Mesh(keyed('racket', createRacketGeometry), propMaterial()); racket.name = 'racket';
  racket.position.y = -0.065; J.racket.add(racket);

  const api = {
    root, joints: J, meshes: { body, head, face, racket }, look: L, lookIndex: li, face, racket,
    anim: { phase: 0, t: null },
    drawCalls: 4,
    triangles: triangles(body.geometry) + triangles(head.geometry) + triangles(face.geometry),
    setFace(name) {
      const t = getFaceTextures()[name]; if (!t) return;
      if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; }
      api.faceName = name;
    },
    // tint: null = original colours; otherwise colours lerp toward it (Robot = white)
    setTint(color, amount = 0.88) { setToonTint(mat, color, amount); },
    setRacketScale(s) { racket.scale.setScalar(s); },
    setFlatten(on) { inner.scale.z = on ? 0.05 : 1; },
    dispose() { body.skeleton.dispose(); mat.dispose(); faceMat.dispose(); },
  };
  api.setFace('normal');
  return api;
}
export { animate } from './animate.js';
