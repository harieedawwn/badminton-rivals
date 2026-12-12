// Pure re-solve helpers for skills that change a Shot after the normal solver (no three.js).
import { trajectory, solveByElevation, solveBySpeed } from '../physics/shuttle.js';
import { COURT } from '../config.js';

const optsOf = (shot, extra) => ({
  type: shot.type, by: shot.by, drag: shot.drag, gravity: shot.gravity, gravityAfterApexMul: shot.gravityAfterApexMul,
  visualAnimation: shot.visualAnimation, flags: { ...shot.flags }, ...extra,
});
export const speedOf = (shot) => Math.hypot(shot.v0[0], shot.v0[1], shot.v0[2]);

// Same landing x, `mul` × launch speed; the target slides deeper until the line clears the net.
export function faster(shot, mul, extra) {
  const land = trajectory(shot).land, dirZ = shot.by === 0 ? -1 : 1, speed = speedOf(shot) * mul;
  let d = Math.max(1, Math.abs(land[1])), out;
  for (let i = 0; i < 12; i++, d += 0.5) {
    out = solveByElevation(shot.p0, [land[0], dirZ * Math.min(d, COURT.halfLen - 0.15)], speed, optsOf(shot, extra));
    if (!trajectory(out).hitNet || d > COURT.halfLen) break;
  }
  return out;
}

// A new target depth (m from the net) at a fixed elevation, lifting it until it clears the net.
export function retarget(shot, x, depth, elev, cap, extra) {
  const dirZ = shot.by === 0 ? -1 : 1;
  let out;
  for (let i = 0; i < 7; i++, elev += 5) {
    out = solveBySpeed(shot.p0, [x, dirZ * depth], elev, cap, optsOf(shot, extra));
    if (!trajectory(out).hitNet) break;
  }
  return out;
}

export function scaled(shot, mul, extra) {
  return { ...shot, v0: shot.v0.map((v) => v * mul), ...extra, flags: { ...shot.flags, ...(extra && extra.flags) } };
}
