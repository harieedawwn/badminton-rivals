// Tiny geometry kit: build vertex-coloured, non-indexed parts and merge them into one geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export const rad = (d) => d * Math.PI / 180;

// color: css/hex | THREE.Color | fn(x,y,z) -> color (positions after the transform, i.e. final local coords)
export function part(list, geo, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color = '#fff' } = {}) {
  _m.compose(_p.set(...at), _q.setFromEuler(_e.set(...rot)), _s.set(...scale));
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(_m);
  g.deleteAttribute('uv');
  const pos = g.attributes.position, out = new Float32Array(pos.count * 3);
  if (typeof color === 'function') {                       // per-triangle (centroid) colour => crisp colour edges
    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      _c.set(color(cx, cy, cz));
      for (let k = 0; k < 3; k++) { out[(i + k) * 3] = _c.r; out[(i + k) * 3 + 1] = _c.g; out[(i + k) * 3 + 2] = _c.b; }
    }
  } else { _c.set(color); for (let i = 0; i < pos.count; i++) { out[i * 3] = _c.r; out[i * 3 + 1] = _c.g; out[i * 3 + 2] = _c.b; } }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  list.push(g);
  return g;
}
export const sphere = (r, w = 24, h = 16, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
// capsule-like limb between two points (tapered cylinder + end balls)
export function limb(list, a, b, r0, r1, color, seg = 16) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  part(list, new THREE.CylinderGeometry(r1, r0, len, seg, Math.max(2, Math.round(len / 0.02)), true), { at: mid.toArray(), rot: [e.x, e.y, e.z], color });
  part(list, sphere(r0, seg, 10), { at: a, color }); part(list, sphere(r1, seg, 10), { at: b, color });
}
export function merge(list) {
  const g = mergeGeometries(list, false);
  list.forEach((x) => x.dispose());
  return g;
}
// deterministic pseudo-random
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
