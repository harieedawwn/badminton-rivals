// Body + garments for the skinned mesh (docs/spec/upgrade2.md §1). Character space: feet at y=0,
// forward = -z, right = +x, rest pose = arms straight down. Every piece is its own smooth surface
// with one solid colour; garment pieces sit 1-4 mm off the surface beneath them.
import * as THREE from 'three';
import { grid, axisTube, ellipsoid, profile, smooth, lerp, clamp, TAU } from './kit.js';

// ---- rig (bind pose, character space) ----
export const RIG = {
  hipY: 0.44, spineY: 0.48, chestY: 0.58, neckY: 0.70, headY: 0.745, headC: 0.945,
  shX: 0.17, shY: 0.635, elbow: 0.14, wrist: 0.265, legX: 0.085, kneeY: 0.276, ankleY: 0.10,
};
// bone order = skinIndex values
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'shoulderL', 'elbowL', 'handL', 'clavR', 'shoulderR', 'elbowR', 'hand', 'racket', 'legL', 'kneeL', 'footL', 'legR', 'kneeR', 'footR'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

// ---- skin weight field per zone (pieces in the same place share weights → no gaps between layers) ----
export function weights(zone, x, y, z) {
  const R = x > 0;
  if (zone === 'torso') {
    const sp = smooth(0.45, 0.51, y), ch = smooth(0.54, 0.60, y), nk = smooth(0.69, 0.715, y), hd = smooth(0.735, 0.76, y);
    const arm = 0.6 * smooth(0.11, 0.165, Math.abs(x)) * smooth(0.57, 0.63, y), k = 1 - arm;
    return [[B.hips, k * (1 - sp)], [B.spine, k * sp * (1 - ch)], [B.chest, k * sp * ch * (1 - nk)], [B.neck, k * sp * ch * nk * (1 - hd)], [B.head, k * sp * ch * nk * hd],
      [R ? B.shoulderR : B.shoulderL, arm]];
  }
  if (zone === 'armR' || zone === 'armL') {
    const s = RIG.shY - y, r = zone === 'armR';
    const ua = smooth(-0.02, 0.025, s), fa = smooth(RIG.elbow - 0.03, RIG.elbow + 0.03, s), h = smooth(RIG.wrist - 0.02, RIG.wrist + 0.01, s);
    return [[B.chest, 1 - ua], [r ? B.shoulderR : B.shoulderL, ua * (1 - fa)], [r ? B.elbowR : B.elbowL, ua * fa * (1 - h)], [r ? B.hand : B.handL, ua * fa * h]];
  }
  if (zone === 'legR' || zone === 'legL') {
    const r = zone === 'legR', th = smooth(0.455, 0.385, y), sh = smooth(RIG.kneeY + 0.03, RIG.kneeY - 0.03, y), ft = smooth(0.125, 0.085, y);
    return [[B.hips, 1 - th], [r ? B.legR : B.legL, th * (1 - sh)], [r ? B.kneeR : B.kneeL, th * sh * (1 - ft)], [r ? B.footR : B.footL, th * sh * ft]];
  }
  if (zone === 'skirt') {
    const t = 0.45 * smooth(0.43, 0.30, y), s = smooth(-0.07, 0.07, x);
    return [[B.hips, 1 - t], [B.legR, t * s], [B.legL, t * (1 - s)]];
  }
  if (zone === 'footR') return [[B.footR, 1]];
  if (zone === 'footL') return [[B.footL, 1]];
  return [[B.hips, 1]];
}

// ---- torso surface: elliptical sections, angle a (0 = back +z, π/2 = right +x, π = front -z) ----
const TORSO = profile([
  [0.44, 0.158, 0.121], [0.47, 0.154, 0.115], [0.52, 0.146, 0.105], [0.56, 0.145, 0.102], [0.60, 0.151, 0.104],
  [0.635, 0.155, 0.104], [0.66, 0.151, 0.1], [0.68, 0.132, 0.09], [0.697, 0.094, 0.073], [0.709, 0.062, 0.057], [0.716, 0.046, 0.046],
]);
const HEM = 0.445, NECK = 0.716;
function tp(a, y, off = 0) {
  const [rx, rz] = TORSO(y), p = [rx * Math.sin(a), y, rz * Math.cos(a)];
  if (!off) return p;
  const e = 0.002, p1 = TORSO(y + e), p0 = TORSO(y - e);
  const du = [rx * Math.cos(a), 0, -rz * Math.sin(a)], dy = [(p1[0] - p0[0]) * Math.sin(a), 2 * e, (p1[1] - p0[1]) * Math.cos(a)];
  const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...du), new THREE.Vector3(...dy)).normalize();
  return [p[0] + n.x * off, p[1] + n.y * off, p[2] + n.z * off];
}
const axisRef = (p) => [0, clamp(p[1], HEM + 0.02, NECK - 0.02), 0];
// patch on the torso: a in [a0, a1], y from lo(a) to hi(a); hem: closed, lipped bottom
function torsoPatch(lo, hi, { a0 = 0, a1 = TAU, off = 0, nu = 40, nv = 10, hem = false } = {}) {
  const full = a1 - a0 >= TAU - 1e-6, extra = hem ? 2 : 0;
  const fn = (u, v) => {
    const a = a0 + u * (a1 - a0), row = v * (nv + extra);
    if (hem && row < 2 - 1e-6) {
      const k = row < 1e-6 ? 0.0 : 0.9, y = row < 1e-6 ? HEM + 0.03 : HEM + 0.005;
      const p = tp(a, HEM, off); return [p[0] * k, y, p[2] * k];
    }
    const t = (row - extra) / nv, l = lo(a), h = Math.max(l, hi(a));
    return tp(a, lerp(l, h, t), off);
  };
  return grid(fn, nu, nv + extra, { wrap: full, ref: axisRef });
}
// side helpers: d = angular distance from the right (π/2) or left (3π/2) side
const dSide = (a, c) => { let d = Math.abs(((a - c) % TAU + TAU) % TAU); return Math.min(d, TAU - d); };
const seam = (a) => Math.min(0.585 + dSide(a, Math.PI / 2) * 0.16, 0.585 + dSide(a, 1.5 * Math.PI) * 0.16);   // raglan seam

function shirt(P, L) {
  const t = L.top, c = (lo, hi, col, o) => P.add(torsoPatch(lo, hi, o), col, 'torso');
  if (t.kind === 'tank') {
    const top = (a) => {
      const s = Math.abs(Math.sin(a)), f = -Math.cos(a);
      return NECK - 0.12 * smooth(0.5, 0.86, s) - 0.045 * smooth(0.2, 1, f) * (1 - smooth(0.45, 0.7, s)) - 0.02 * smooth(0.2, 1, -f) * (1 - smooth(0.45, 0.7, s));
    };
    c(() => HEM, top, t.body, { hem: true, nv: 8, nu: 30 });
    c(() => 0.56, () => NECK, L.skin, { off: -0.0045, nv: 4, nu: 24 });
    for (const ctr of [Math.PI / 2, 1.5 * Math.PI]) c(() => HEM, top, t.panel, { a0: ctr - 0.62, a1: ctr + 0.62, off: 0.0015, nu: 8, nv: 8 });
    return;
  }
  c(() => HEM, () => NECK, t.body, { hem: true, nv: 8, nu: 28 });
  if (t.kind === 'raglan') {
    for (const ctr of [Math.PI / 2, 1.5 * Math.PI]) c(seam, () => NECK, t.sleeve, { a0: ctr - 0.82, a1: ctr + 0.82, off: 0.0015, nu: 12, nv: 4 });
    if (t.band) {
      const f = (a) => 0.555 - 0.084 * Math.sin(a), w = 0.021;
      const hi = (a) => Math.min(f(a) + w, seam(a)), lo = (a) => Math.min(f(a) - w, hi(a));
      c(lo, hi, t.band, { off: 0.0028, nu: 40, nv: 2 });
    }
  }
  if (t.kind === 'yoke') c(() => 0.622, () => NECK, t.yoke, { off: 0.0015, nu: 28, nv: 3 });
  if (t.kind === 'polo') {
    // collar stand (ring around the neck) + 2 fold-over flaps meeting in a V at the front
    P.add(axisTube([0, 0.694, 0.004], [0, 1, -0.12], 0.034, (v) => { const r = lerp(0.057, 0.05, v); return [r, r * 0.97]; }, 16, 2), t.collar, 'torso');
    for (const s of [1, -1]) {
      const a0 = s > 0 ? Math.PI + 0.06 : Math.PI - 1.15, a1 = s > 0 ? Math.PI + 1.15 : Math.PI - 0.06;
      const lo = (a) => { const k = clamp(Math.abs(a - Math.PI) / 1.15, 0, 1); return lerp(0.628, 0.688, Math.pow(k, 0.8)); };
      c(lo, () => NECK - 0.004, t.collar, { a0, a1, off: 0.004, nu: 8, nv: 3 });
    }
  }
}

// ---- arms (zone armR/armL), straight down from the shoulder pivot ----
const ARM = profile([[-0.04, 0.003], [-0.031, 0.029], [-0.014, 0.042], [0, 0.045], [0.07, 0.042], [0.14, 0.037], [0.19, 0.036], [0.25, 0.03], [0.265, 0.029], [0.272, 0.021], [0.277, 0.004]]);
const SLEEVE = profile([[0, 0.004], [0.1, 0.03], [0.25, 0.046], [0.42, 0.053], [0.7, 0.0545], [0.93, 0.0545], [0.97, 0.052], [1, 0.046]]);
function arm(P, L, side) {
  const x = side * RIG.shX, zone = side > 0 ? 'armR' : 'armL', t = L.top, top = RIG.shY;
  const tube = (s0, s1, rf, col, nu = 16, nv = 12) => P.add(axisTube([x, top - s0, 0], [0, -1, 0], s1 - s0, (v) => { const r = rf(lerp(s0, s1, v)); return [r, r * 1.04]; }, nu, nv), col, zone);
  tube(-0.04, 0.277, (s) => ARM(s)[0], L.skin, 10, 11);
  const hy = top - 0.302;
  P.add(ellipsoid([x, hy, -0.003], [0.026, 0.043, 0.035], 10, 6), L.skin, zone);                  // mitten
  P.add(ellipsoid([x - side * 0.006, hy + 0.012, -0.03], [0.014, 0.024, 0.015], 6, 4), L.skin, zone);   // thumb
  if (t.kind !== 'tank') {
    const col = t.kind === 'raglan' ? t.sleeve : t.body;
    tube(-0.045, 0.09, (s) => SLEEVE((s + 0.045) / 0.135)[0], col, 14, 6);
    if (t.kind === 'polo') tube(0.07, 0.086, () => 0.0565, t.collar, 14, 1);
  }
  if (L.wrist) tube(0.2, 0.245, (s) => ARM(s)[0] + 0.002 + 0.0055 * Math.sin(clamp((s - 0.2) / 0.045, 0, 1) * Math.PI) ** 0.4, L.wrist, 10, 3);
}

// ---- legs (zone legR/legL), socks, shoes ----
const LEG = profile([[-0.035, 0.004], [-0.022, 0.04], [0, 0.06], [0.06, 0.062], [0.12, 0.057], [0.164, 0.049], [0.2, 0.05], [0.24, 0.051], [0.29, 0.044], [0.34, 0.036], [0.39, 0.035]]);
function leg(P, L, side) {
  const x = side * RIG.legX, zone = side > 0 ? 'legR' : 'legL', h = RIG.hipY;
  const tube = (s0, s1, rf, col, nu = 16, nv = 12) => P.add(axisTube([x, h - s0, 0], [0, -1, 0], s1 - s0, (v) => { const r = rf(lerp(s0, s1, v)); return [r, r * 1.05]; }, nu, nv), col, zone);
  tube(-0.035, 0.39, (s) => LEG(s)[0], L.skin, 12, 12);
  const sockTop = 0.31;                                                                  // s at y = 0.13
  tube(sockTop, 0.385, (s) => LEG(s)[0] + 0.003 + 0.0015 * smooth(sockTop + 0.008, sockTop, s), L.sock, 12, 2);
  if (L.sockStripe) tube(sockTop + 0.012, sockTop + 0.022, (s) => LEG(s)[0] + 0.0045, L.sockStripe, 12, 1);
  const fz = side > 0 ? 'footR' : 'footL';
  P.add(ellipsoid([x, 0.047, -0.024], [0.05, 0.046, 0.088], 12, 7), L.shoes[0], fz);              // upper
  const sole = new THREE.CylinderGeometry(1, 1, 1, 14, 1); sole.scale(0.056, 0.024, 0.097); sole.translate(x, 0.012, -0.026);
  P.add(sole, L.shoes[1], fz);
}

// ---- shorts: waistband + two leg tubes morphing from a half-pelvis "D" into a flared circle ----
const PELVIS = profile([[0.33, 0.152, 0.112], [0.40, 0.152, 0.112], [0.44, 0.149, 0.109], [0.478, 0.143, 0.104]]);
function shorts(P, L) {
  const col = L.bottom.color, TOP = 0.478, HEMY = 0.33, nu = 16, nv = 9;
  P.add(torsoBand(0.448, TOP, 0.0, (y) => PELVIS(y).map((r) => r + 0.002), 28, 1), col, 'torso');
  for (const side of [1, -1]) {
    const zone = side > 0 ? 'legR' : 'legL', rows = nv + 2;
    const pt = (u, v) => {
      const row = v * rows, ph = u * TAU, sn = Math.sin(ph), cs = Math.cos(ph);
      const yy = row <= nv ? lerp(TOP, HEMY, row / nv) : HEMY + (row - nv) * 0.0035;
      const lip = row <= nv ? 1 : 1 - (row - nv) * 0.045;
      const [rx, rz] = PELVIS(yy), k = smooth(0.37, 0.43, yy);
      const cx = side * (0.086 + Math.max(0, 0.39 - yy) * 0.1), rl = 0.072 + Math.max(0, 0.39 - yy) * 0.2;
      const px = side * rx * Math.max(sn, 0), pz = rz * cs, lx = cx + side * rl * sn * lip, lz = rl * cs * 1.04 * lip;
      return [lerp(lx, px, k), yy, lerp(lz, pz, k)];
    };
    const g = grid(pt, nu, rows, { ref: (p) => [side * 0.075, p[1], 0] });
    // analytic normals on the pelvis part (kills the shading crease along the front/back centre line)
    const n = g.attributes.normal, p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < n.count; i++) {
      const ph = (i % nu) / nu * TAU, sn = Math.sin(ph), y = p.getY(i), k = smooth(0.37, 0.43, y);
      if (sn < -1e-4 || k < 0.01) continue;
      const [rx, rz] = PELVIS(y);
      v.set(side * sn / rx, 0, Math.cos(ph) / rz).normalize();
      const w = new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).lerp(v, k).normalize();
      n.setXYZ(i, w.x, w.y, w.z);
    }
    P.add(g, col, zone);
  }
}
function torsoBand(y0, y1, off, rf, nu = 28, nv = 1) {
  return grid((u, v) => { const a = u * TAU, y = lerp(y0, y1, v), [rx, rz] = rf(y); return [rx * Math.sin(a), y, rz * Math.cos(a)]; }, nu, nv, { ref: (p) => [0, p[1], 0] });
}

// ---- pleated skirt: flared lathe, 14 knife pleats (saw-tooth radius), crisp folds, lined inside ----
const SKIRT = profile([[0.30, 0.19], [0.36, 0.174], [0.42, 0.157], [0.45, 0.149], [0.478, 0.141]]);
function skirt(P, L) {
  const col = L.bottom.color, N = 14, nv = 4, TOP = 0.478, BOT = 0.30;
  const pt = (a, y, saw, inset) => {
    const r = SKIRT(y)[0] * (1 + 0.1 * smooth(0.47, 0.38, y) * saw) - inset, zr = lerp(0.88, 0.72, (y - BOT) / (TOP - BOT));
    return [r * Math.sin(a), y, r * zr * Math.cos(a)];
  };
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * TAU, w = TAU / N, a1 = a0 + w * 0.84, a2 = a0 + w;
    for (const inset of [0, 0.0025]) {
      const face = grid((u, v) => pt(lerp(a0, a1, u), lerp(TOP, BOT, v), lerp(-1, 1, u), inset), 2, nv, { wrap: false, ref: (p) => [0, p[1], 0], inward: inset > 0 });
      const step = grid((u, v) => pt(lerp(a1, a2, u), lerp(TOP, BOT, v), lerp(1, -1, u), inset), 1, nv, { wrap: false, ref: (p) => [0, p[1], 0], inward: inset > 0 });
      P.add(face, col, 'skirt'); P.add(step, col, 'skirt');
    }
  }
}

function neck(P, L) {
  P.add(axisTube([0, 0.672, 0.006], [0, 1, 0], 0.12, () => [0.044, 0.042], 12, 1), L.skin, 'torso');
}

export function buildBody(P, L) {
  shirt(P, L); neck(P, L);
  for (const s of [1, -1]) { arm(P, L, s); leg(P, L, s); }
  if (L.bottom.kind === 'skirt') skirt(P, L); else shorts(P, L);
}
