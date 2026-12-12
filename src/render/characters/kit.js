// Geometry kit.
// - part/sphere/merge: non-indexed, vertex-coloured parts for props (racket, shuttle).
// - Piece builders for characters: indexed, smooth-normal surfaces with ONE constant colour each
//   (colour boundaries are surface boundaries, never per-vertex transitions).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export const rad = (d) => d * Math.PI / 180;
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

// ---------- props (unchanged API) ----------
export function part(list, geo, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color = '#fff' } = {}) {
  _m.compose(_p.set(...at), _q.setFromEuler(_e.set(...rot)), _s.set(...scale));
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(_m);
  g.deleteAttribute('uv');
  const pos = g.attributes.position, out = new Float32Array(pos.count * 3);
  _c.set(color); for (let i = 0; i < pos.count; i++) { out[i * 3] = _c.r; out[i * 3 + 1] = _c.g; out[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  list.push(g);
  return g;
}
export const sphere = (r, w = 24, h = 16, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
export function merge(list) {
  const g = mergeGeometries(list, false);
  list.forEach((x) => x.dispose());
  return g;
}
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- smooth 1-D profile: keys [[t, v0, v1, ...], ...] sorted by t, cubic Hermite ----------
export function profile(keys) {
  const n = keys.length, w = keys[0].length - 1;
  const tan = keys.map((k, i) => {
    const a = keys[Math.max(0, i - 1)], b = keys[Math.min(n - 1, i + 1)], dt = b[0] - a[0] || 1;
    return k.slice(1).map((_, j) => (b[j + 1] - a[j + 1]) / dt);
  });
  return (t) => {
    if (t <= keys[0][0]) return keys[0].slice(1);
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0; while (keys[i + 1][0] < t) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], s = (t - a[0]) / h, s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
    const out = new Array(w);
    for (let j = 0; j < w; j++) out[j] = h00 * a[j + 1] + h10 * h * tan[i][j] + h01 * b[j + 1] + h11 * h * tan[i + 1][j];
    return out;
  };
}

// ---------- parametric grid: fn(u, v) -> [x,y,z], u,v in [0,1] ----------
// wrap: u is periodic (no seam column, normals blend across). ref(p) -> interior point used to orient faces outward.
export function grid(fn, nu, nv, { wrap = true, ref = null, inward = false, normals = null } = {}) {
  const cols = wrap ? nu : nu + 1, P = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) P.push(...fn(i / nu, j / nv));
  const idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * cols + i, b = j * cols + (wrap ? (i + 1) % cols : i + 1), c = a + cols, d = b + cols;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  orient(g, ref, inward);
  if (normals) normals(g);
  return g;
}
// flip winding so normals point away from ref(p) (or toward it when inward)
export function orient(g, ref, inward = false) {
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), r = new THREE.Vector3();
  let c = null;
  if (!ref) { g.computeBoundingBox(); c = g.boundingBox.getCenter(new THREE.Vector3()); }
  let s = 0;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (ref) r.fromArray(ref(v.toArray())); else r.copy(c);
    s += (n.getX(i) * (v.x - r.x) + n.getY(i) * (v.y - r.y) + n.getZ(i) * (v.z - r.z));
  }
  if ((s < 0) !== inward) flip(g);
  return g;
}
export function flip(g) {
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.index.needsUpdate = true;
  const n = g.attributes.normal; for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i];
}

// tube around an axis: point(s) on the axis (axis = unit dir, start a), radius fn r(t) -> [rx, rz], t in [0,1].
// Frame: u around the axis; cross-section ellipse in the axis-normal plane (e1, e2).
export function axisTube(a, axis, len, rfn, nu, nv, { e1 = null, ref = true } = {}) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...axis).normalize();
  const E1 = e1 ? new THREE.Vector3(...e1) : (Math.abs(D.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
  E1.sub(D.clone().multiplyScalar(E1.dot(D))).normalize();
  const E2 = new THREE.Vector3().crossVectors(D, E1);
  const fn = (u, v) => {
    const [r1, r2] = rfn(v), ang = u * TAU, c = A.clone().addScaledVector(D, v * len);
    return c.addScaledVector(E1, Math.cos(ang) * r1).addScaledVector(E2, Math.sin(ang) * r2).toArray();
  };
  return grid(fn, nu, nv, { ref: ref ? (p) => { const t = clamp(new THREE.Vector3(...p).sub(A).dot(D), 0, len); return A.clone().addScaledVector(D, t).toArray(); } : null });
}

// ellipsoid (indexed, smooth): centre, radii, segments, optional theta range (from +y)
export function ellipsoid(c, r, w = 16, h = 10, th0 = 0, th1 = Math.PI, ph0 = 0, ph1 = TAU) {
  const g = new THREE.SphereGeometry(1, w, h, ph0, ph1 - ph0, th0, th1 - th0);
  g.deleteAttribute('uv');
  g.scale(...(Array.isArray(r) ? r : [r, r, r])); g.translate(...c);
  return g;
}

// swept lock (hair): CatmullRom through pts, cross-section ellipse (width along the head tangent,
// thickness along the radial dir from `centre`), widths taper w(s) and t(s).
export function lock(pts, { w = [0.05, 0.004], t = [0.03, 0.003], nu = 7, nv = 8, centre = [0, 0, 0], pow = 1.2 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const C = new THREE.Vector3(...centre), T = new THREE.Vector3(), R = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  const fn = (u, v) => {
    const p = curve.getPoint(v); curve.getTangent(v, T);
    R.copy(p).sub(C).normalize();
    B.crossVectors(T, R); if (B.lengthSq() < 1e-6) B.set(1, 0, 0); B.normalize();
    N.crossVectors(B, T).normalize();
    const k = Math.pow(v, pow), ww = lerp(w[0], w[1], k), tt = lerp(t[0], t[1], k), a = u * TAU;
    return p.clone().addScaledVector(B, Math.cos(a) * ww).addScaledVector(N, Math.sin(a) * tt).toArray();
  };
  const ref = (p) => { const v = new THREE.Vector3(...p); let best = 0, bd = 1e9; for (let i = 0; i <= 16; i++) { const d = curve.getPoint(i / 16).distanceToSquared(v); if (d < bd) { bd = d; best = i / 16; } } return curve.getPoint(best).toArray(); };
  return grid(fn, nu, nv, { ref });
}

// ---------- piece list: constant colour + skin zone, merged into one geometry ----------
export class Pieces {
  constructor() { this.list = []; }
  add(geo, color, zone = null) { this.list.push({ geo, color, zone }); return geo; }
  // weightFn(zone, x, y, z) -> [[boneIndex, w], ...] (null = no skin attributes)
  build(weightFn = null) {
    const geos = this.list.map(({ geo, color, zone }) => {
      const g = geo.index ? geo : geo; // keep indexed
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      const n = g.attributes.position.count, col = new Float32Array(n * 3);
      _c.set(color);
      for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (weightFn) {
        const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = g.attributes.position;
        for (let i = 0; i < n; i++) {
          const ws = weightFn(zone, p.getX(i), p.getY(i), p.getZ(i)).filter((x) => x[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
          const tot = ws.reduce((s, x) => s + x[1], 0) || 1;
          ws.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / tot; });
        }
        g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
        g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      }
      if (!g.index) g.setIndex([...Array(n).keys()]);
      return g;
    });
    const g = mergeGeometries(geos, false);
    geos.forEach((x) => x.dispose());
    this.list = [];
    return g;
  }
}
