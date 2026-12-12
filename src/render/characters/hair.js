// Head, hair (layered locks over a scalp cap) and head accessories. Head-local coords: origin = head
// centre, forward = -z. Spherical helper: θ from +y (top), φ = 0 back (+z), π/2 right (+x), π front (-z).
import * as THREE from 'three';
import { grid, ellipsoid, lock, axisTube, smooth, lerp, rng, TAU } from './kit.js';

const PI = Math.PI;
export const dir = (th, ph, r = 1) => [r * Math.sin(th) * Math.sin(ph), r * Math.cos(th), r * Math.sin(th) * Math.cos(ph)];
const front = (ph) => (1 - Math.cos(ph)) / 2;                                    // 1 at the front, 0 at the back
const hairline = (f, s, b) => (ph) => { const k = front(ph); return k < 0.5 ? lerp(b, s, Math.pow(smooth(0, 0.5, k), 1.8)) : lerp(s, f, smooth(0.5, 1, k)); };
const centreRef = () => [0, 0, 0];

// scalp cap down to a hairline θmax(φ); last row tucks under (rounded edge, nothing floats)
function cap(r, thMax, { nu = 20, nv = 6, sy = 1, tuck = 0.012 } = {}) {
  return grid((u, v) => {
    const ph = u * TAU, row = v * (nv + 1);
    const th = row <= nv ? thMax(ph) * Math.pow(row / nv, 0.9) : thMax(ph) + 0.02;
    const rr = row <= nv ? r : 0.197, p = dir(th, ph, rr);
    return [p[0], p[1] * (p[1] > 0 ? sy : 1), p[2]];
  }, nu, nv + 1, { ref: centreRef });
}
// lock from spherical points [θ, φ, r]
const L = (pts, o) => lock(pts.map(([t, p, r]) => dir(t, p, r)), { nu: 5, nv: 6, ...o });
// orient a geometry so its local +z axis points along d, then move to p
function place(g, p, d, up = [0, 1, 0]) {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(...d), new THREE.Vector3(...up));
  g.applyMatrix4(m); g.translate(...p); return g;
}

// Fringe (tóc mái): one shaped shell over the forehead, puffed in the middle rows, bottom edge cut into
// pointed locks (valleys slightly sunk → strand volume), rows swept sideways; last row tucks onto the forehead.
// base(x): edge θ across the fringe, x in [-1, 1] (left → right as seen from the front).
function fringe({ w = 1.0, base, tips = 5, amp = 0.2, sweep = 0, top = 0.35, rTop = 0.205, rMid = 0.224, rEdge = 0.212, rTuck = 0.203, nv = 5, pow = 1.3 }) {
  return grid((u, v) => {
    const row = v * (nv + 1), x = u * 2 - 1, k = Math.min(row / nv, 1);
    const f = Math.pow(1 - Math.abs(2 * ((u * tips) % 1) - 1), pow), edge = base(x) + amp * f;
    const th = row <= nv ? lerp(top, edge, k) : edge + 0.015, ph = PI - x * w - sweep * k * k;
    const r = row <= nv ? (lerp(rTop, rEdge, k) + (rMid - lerp(rTop, rEdge, 0.5)) * Math.sin(PI * k)) * (1 - 0.03 * (1 - f) * k) : rTuck;
    return dir(th, ph, r);
  }, tips * 4, nv + 1, { wrap: false, ref: centreRef });
}

const STYLES = {
  spiky(P, c) {
    P.add(cap(0.207, hairline(0.95, 1.55, 2.2)), c);
    const sp = [[0.1, 0.3, 0.07, -0.08], [0.32, PI, 0.075, -0.16], [0.5, PI - 0.85, 0.1, -0.12], [0.5, PI + 0.85, 0.1, -0.12],
      [0.78, PI / 2, 0.095, -0.08], [0.78, 1.5 * PI, 0.095, -0.08], [0.45, 0.75, 0.085, -0.04], [0.45, -0.75, 0.085, -0.04]];
    for (const [t, p, len, dt] of sp) {
      const t2 = Math.max(0.02, t + dt);
      P.add(L([[t, p, 0.17], [t, p, 0.208], [lerp(t, t2, 0.5), p, 0.208 + len * 0.55], [t2, p, 0.208 + len]], { w: [0.058, 0.004], t: [0.03, 0.003] }), c);
    }
    P.add(fringe({ base: (x) => 1.02 + 0.2 * x * x, tips: 5, amp: 0.34, pow: 1.7, rMid: 0.232, rEdge: 0.223, rTuck: 0.215 }), c);
  },
  ponytail(P, c, H) {
    P.add(cap(0.208, hairline(0.98, 1.5, 2.25)), c);
    P.add(fringe({ base: (x) => 1.13 + 0.1 * x + 0.22 * x * x, tips: 4, amp: 0.22, sweep: 0.3 }), c);
    for (const s of [1, -1]) P.add(L([[0.6, PI + s * 0.7, 0.2], [1.15, PI + s * 0.92, 0.218], [1.55, PI + s * 1.0, 0.214], [1.95, PI + s * 1.04, 0.206]], { w: [0.042, 0.008], t: [0.018, 0.004] }), c);
    const tie = dir(0.74, 0, 0.226);
    P.add(L([[0.7, 0, 0.17], [0.74, 0, 0.236], [0.92, 0, 0.285], [1.2, 0, 0.29], [1.62, 0, 0.27], [1.95, 0, 0.245]], { w: [0.08, 0.018], t: [0.068, 0.014], nu: 7, nv: 9, pow: 1.3 }), c);
    P.add(place(new THREE.TorusGeometry(0.04, 0.013, 6, 14), tie, dir(0.74, 0)), H.tie);
  },
  short(P, c) {
    P.add(cap(0.212, hairline(1.0, 1.45, 2.25), { sy: 1.06 }), c);
    P.add(fringe({ base: (x) => 1.1 - 0.08 * x + 0.22 * x * x, tips: 5, amp: 0.18, sweep: -0.35, rTop: 0.21, rMid: 0.229, rEdge: 0.215 }), c);
    for (const s of [1, -1]) P.add(L([[1.1, PI + s * 1.15, 0.2], [1.35, PI + s * 1.22, 0.213], [1.62, PI + s * 1.25, 0.207]], { w: [0.03, 0.01], t: [0.012, 0.004] }), c);
  },
  bob(P, c) {
    P.add(cap(0.209, hairline(1.0, 1.5, 2.1)), c);
    const span = TAU - 2.05, nu = 14, nv = 6;
    for (const inner of [0, 1]) {
      P.add(grid((u, v) => {
        const ph = PI + 1.025 + u * span, row = v * (nv + 1);
        const th = row <= nv ? lerp(0.5, 2.12, row / nv) : 2.14, k = smooth(1.2, 2.05, th);
        const r = (row <= nv ? 0.214 + 0.024 * k : 0.218) - inner * 0.008;
        return dir(th, ph, r);
      }, nu, nv + 1, { wrap: false, ref: centreRef, inward: !!inner }), c);
    }
    P.add(fringe({ w: 1.05, base: (x) => 1.26 + 0.12 * x * x, tips: 7, amp: 0.08, pow: 1, nv: 4, rMid: 0.226, rEdge: 0.216 }), c);
  },
  curly(P, c) {
    const hl = hairline(1.02, 1.5, 2.25);
    P.add(cap(0.207, hl), c);
    const R = rng(11), N = 44;
    for (let i = 0, n = 0; i < N && n < 20; i++) {
      const y = 1 - (i + 0.5) / N * 2, th = Math.acos(y), ph = i * 2.39996 + 0.4;
      if (th > hl(ph) - 0.1) continue;
      const r = 0.047 + R() * 0.01;
      P.add(ellipsoid(dir(th, ph, 0.194), [r, r * 0.92, r], 6, 5), c); n++;
    }
    for (const d of [-0.72, -0.36, 0, 0.36, 0.72]) P.add(ellipsoid(dir(1.08 + Math.abs(d) * 0.12, PI + d, 0.197), [0.042, 0.038, 0.036], 6, 5), c);   // curly fringe line
  },
  bun(P, c, H) {
    P.add(cap(0.208, hairline(0.95, 1.5, 2.15)), c);
    P.add(fringe({ base: (x) => 1.12 - 0.1 * x + 0.22 * x * x, tips: 4, amp: 0.22, sweep: -0.3 }), c);
    for (const s of [1, -1]) P.add(L([[0.7, PI + s * 0.8, 0.2], [1.2, PI + s * 0.98, 0.216], [1.72, PI + s * 1.05, 0.208]], { w: [0.036, 0.008], t: [0.016, 0.004] }), c);
    P.add(ellipsoid(dir(1.8, 0, 0.245), [0.074, 0.07, 0.066], 12, 8), c);
    const clip = new THREE.CapsuleGeometry(0.009, 0.034, 3, 6); clip.rotateZ(PI / 2);
    P.add(place(clip, dir(0.92, PI + 0.72, 0.224), dir(0.92, PI + 0.72), dir(0.92 - 0.6, PI + 0.72)), H.clip);
  },
};

function headband(P, col) {
  const rows = [[1.053, 0.205], [1.06, 0.2135], [1.275, 0.2135], [1.282, 0.205]], m = new THREE.Matrix4().makeRotationX(-0.18);
  P.add(grid((u, v) => {
    const i = Math.round(v * 3), [th, r] = rows[i], p = new THREE.Vector3(...dir(th, u * TAU, r)).applyMatrix4(m);
    return p.toArray();
  }, 24, 3, { ref: centreRef }), col);
}
function backwardsCap(P, col) {
  P.add(grid((u, v) => { const row = v * 7, th = row <= 6 ? 1.2 * Math.pow(row / 6, 0.85) : 1.22; return dir(th, u * TAU, row <= 6 ? 0.228 : 0.212); }, 20, 7, { ref: centreRef }), col);
  for (const s of [1, -1]) {
    P.add(grid((u, v) => {
      const ph = lerp(-0.85, 0.85, u), b = dir(1.17, ph, 0.226), out = v * 0.105 * (1 - 0.45 * (2 * u - 1) ** 2);
      return [b[0] + Math.sin(ph) * out, b[1] - v * 0.022 + (s > 0 ? 0.004 : 0), b[2] + Math.cos(ph) * out];
    }, 10, 3, { wrap: false, ref: (p) => [p[0], p[1] - s, p[2]] }), col);
  }
  P.add(ellipsoid([0, 0.228, 0], [0.016, 0.009, 0.016], 6, 4), col);
}
function glasses(P, col) {
  for (const s of [1, -1]) {
    P.add(place(new THREE.TorusGeometry(0.045, 0.0065, 6, 20), [s * 0.078, -0.03, -0.186], [s * 0.25, 0, -1]), col);
    P.add(axisTube([s * 0.122, -0.026, -0.165], [s * 0.45, 0.03, 1], 0.165, () => [0.004, 0.004], 4, 1), col);
  }
  P.add(axisTube([-0.034, -0.018, -0.197], [1, 0, 0], 0.068, () => [0.0045, 0.0045], 4, 1), col);
}

export function buildHead(P, L) {
  P.add(ellipsoid([0, 0, 0], 0.2, 18, 12), L.skin);
  if (L.hair.style !== 'curly' && L.hair.style !== 'bob') for (const s of [1, -1]) P.add(ellipsoid([s * 0.196, -0.022, 0.012], [0.022, 0.034, 0.026], 6, 4), L.skin);
  STYLES[L.hair.style](P, L.hair.color, L.hair);
  if (L.headband) headband(P, L.headband);
  if (L.cap) backwardsCap(P, L.cap);
  if (L.glasses) glasses(P, L.glasses);
}
