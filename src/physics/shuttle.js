// Shuttle physics core. A Shot is pure data: (p0, v0, drag, gravity, gravityAfterApexMul).
// Skills change Shot fields; they never touch the integrator. Visual animation lives elsewhere.
// Integrator uses only + - * / sqrt at a fixed step → identical on every device (online-safe).
import { SHUTTLE, COURT } from '../config.js';

const DT = SHUTTLE.dt;
const MAX_T = 6;

export function makeShot(p0, v0, opts = {}) {
  return {
    p0: [...p0], v0: [...v0],
    drag: opts.drag ?? SHUTTLE.drag,
    gravity: opts.gravity ?? SHUTTLE.gravity,
    gravityAfterApexMul: opts.gravityAfterApexMul ?? 1,
    flags: { hidePreview: false, unblockableByNormalHit: false, ...(opts.flags || {}) },
    type: opts.type || 'clear',          // actualShot type
    visualAnimation: opts.visualAnimation || opts.type || 'clear',
    by: opts.by ?? 0,                    // 0 = near (+Z) player, 1 = far (-Z)
    t0: opts.t0 ?? 0,
  };
}

// Full trajectory sampled at DT until it lands (y<=0) or hits the net.
export function trajectory(shot) {
  const n = Math.ceil(MAX_T / DT);
  const pts = new Float32Array((n + 1) * 3);
  let [x, y, z] = shot.p0, [vx, vy, vz] = shot.v0;
  const k = shot.drag, g = shot.gravity;
  let apex = false, apexY = y, i = 0, hitNet = false, tNet = -1;
  pts[0] = x; pts[1] = y; pts[2] = z;
  while (i < n) {
    const v = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const gm = apex ? g * shot.gravityAfterApexMul : g;
    vx += (-k * v * vx) * DT;
    vy += (-gm - k * v * vy) * DT;
    vz += (-k * v * vz) * DT;
    const pz = z;
    x += vx * DT; y += vy * DT; z += vz * DT;
    if (!apex && vy <= 0) { apex = true; apexY = y; }
    i++;
    // net plane crossing
    if (!hitNet && ((pz > 0 && z <= 0) || (pz < 0 && z >= 0)) && Math.abs(x) <= COURT.halfWidth + 0.1) {
      if (y < COURT.netHeightCenter) { hitNet = true; tNet = i * DT; z = pz > 0 ? 0.04 : -0.04; vx *= 0.1; vz = (pz > 0 ? 0.5 : -0.5); vy = Math.min(vy, 0) * 0.2; }
    }
    if (y <= 0) { y = 0; pts[i * 3] = x; pts[i * 3 + 1] = 0; pts[i * 3 + 2] = z; break; }
    pts[i * 3] = x; pts[i * 3 + 1] = y; pts[i * 3 + 2] = z;
  }
  return { pts, n: i, dt: DT, tLand: i * DT, land: [x, z], hitNet, tNet, apexY, shot };
}

export function sample(traj, t, out = [0, 0, 0]) {
  const f = Math.max(0, Math.min(traj.n, t / traj.dt));
  const i = Math.floor(f), j = Math.min(traj.n, i + 1), a = f - i, p = traj.pts;
  out[0] = p[i * 3] + (p[j * 3] - p[i * 3]) * a;
  out[1] = p[i * 3 + 1] + (p[j * 3 + 1] - p[i * 3 + 1]) * a;
  out[2] = p[i * 3 + 2] + (p[j * 3 + 2] - p[i * 3 + 2]) * a;
  return out;
}

// First time ≥ tFrom at which the shuttle is at/below height h while descending (for AI + reach checks).
export function timeAtHeight(traj, h, tFrom = 0) {
  const p = traj.pts;
  for (let i = Math.max(1, Math.floor(tFrom / traj.dt)); i <= traj.n; i++) {
    if (p[i * 3 + 1] <= h && p[i * 3 + 1] < p[(i - 1) * 3 + 1]) return i * traj.dt;
  }
  return traj.tLand;
}

function dirVec(from, target, elevDeg, speed) {
  const dx = target[0] - from[0], dz = target[1] - from[2];
  const d = Math.hypot(dx, dz) || 1, e = elevDeg * Math.PI / 180;
  const h = Math.cos(e) * speed;
  return [dx / d * h, Math.sin(e) * speed, dz / d * h];
}

function rangeAlong(from, target, v0, opts) {
  const tr = trajectory(makeShot(from, v0, opts));
  const dx = target[0] - from[0], dz = target[1] - from[2], d = Math.hypot(dx, dz) || 1;
  return { r: ((tr.land[0] - from[0]) * dx + (tr.land[1] - from[2]) * dz) / d, d, tr };
}

// Solve launch speed for a fixed elevation so the shuttle lands on target (x,z). Clamped by cap.
export function solveBySpeed(from, target, elevDeg, cap, opts = {}) {
  let lo = 1, hi = cap, best = null;
  for (let it = 0; it < 22; it++) {
    const s = (lo + hi) / 2, res = rangeAlong(from, target, dirVec(from, target, elevDeg, s), opts);
    best = s;
    if (res.r < res.d) lo = s; else hi = s;
  }
  return makeShot(from, dirVec(from, target, elevDeg, best), opts);
}

// Solve elevation for a fixed speed (smash / fast shots).
export function solveByElevation(from, target, speed, opts = {}, lo = -45, hi = 20) {
  let e = lo;
  for (let it = 0; it < 22; it++) {
    e = (lo + hi) / 2;
    const res = rangeAlong(from, target, dirVec(from, target, e, speed), opts);
    if (res.r < res.d) lo = e; else hi = e;
  }
  return makeShot(from, dirVec(from, target, e, speed), opts);
}

export function isIn(land, side /* 1 = must land on far half (z<0) */) {
  const [x, z] = land;
  if (Math.abs(x) > COURT.singlesHalfWidth + 0.02) return false;
  return side === 1 ? (z < 0 && z >= -COURT.halfLen - 0.02) : (z > 0 && z <= COURT.halfLen + 0.02);
}
