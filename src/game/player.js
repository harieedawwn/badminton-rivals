// Player controller: movement, jump, stamina, swing window + whiff lock. Pure (no three.js).
// Input per step: {mx, mz (world), aimX (live right-stick x, local), swing: {x, y} | null (release, local), jumpDown, jumpHeld}
import { JUMP, SWING, STAMINA, CHAR, CONTROL, COURT, RALLY } from '../config.js';
import { createMover, stepMove } from './movement.js';

export function createPlayer(side) {
  return {
    side, x: 0, z: side === 0 ? RALLY.recvZ : -RALLY.recvZ, y: 0, vy: 0,
    jumpT: -1, grounded: true,
    mover: createMover(),
    swingT: 0, swing: null, lockT: 0, buf: null, bufT: 0, aimX: 0, lastSwingKind: null, swingAnim: 0,
    frozen: false, knocked: false, mods: { reach: 1, runSpeed: 1 }, skillMods: { reach: 1, runSpeed: 1 }, _m: { runSpeed: 1 },
  };
}

export const dirZOf = (side) => (side === 0 ? -1 : 1);

export function placePlayer(p, x, z) {
  p.x = x; p.z = z; p.y = 0; p.vy = 0; p.grounded = true; p.jumpT = -1;
  p.mover.speed = 0; p.mover.vx = 0; p.mover.vz = 0; p.mover.warm = 0;
  p.mover.dirX = 0; p.mover.dirZ = dirZOf(p.side);
  p.swingT = 0; p.swing = null; p.lockT = 0;
}

export function hitCenter(p, out = [0, 0, 0]) {
  const mirror = p.side === 0 ? 1 : -1;
  const ax = p.swingT > 0 && p.swing ? p.swing.x : p.aimX;
  out[0] = p.x + CONTROL.sideOffset * Math.max(-1, Math.min(1, ax)) * mirror;
  out[1] = CHAR.baseContactH + p.y;
  out[2] = p.z + CONTROL.forwardOffset * dirZOf(p.side);
  return out;
}

// Returns true if a swing just started this step (caller checks the hit sphere).
export function stepPlayer(p, inp, dt, ev, lockMove = false) {
  if (p.frozen) inp = NO_INPUT;
  p._m.runSpeed = (p.mods.runSpeed ?? 1) * (p.skillMods.runSpeed ?? 1);
  stepMove(p.mover, lockMove ? 0 : inp.mx, lockMove ? 0 : inp.mz, dt, p._m, ev);
  p.x += p.mover.vx * dt; p.z += p.mover.vz * dt;
  const b = RALLY.bounds, lim = COURT.halfWidth + b.xPad;
  p.x = Math.max(-lim, Math.min(lim, p.x));
  if (p.side === 0) p.z = Math.max(b.zNet, Math.min(COURT.halfLen + b.zBack, p.z));
  else p.z = Math.min(-b.zNet, Math.max(-COURT.halfLen - b.zBack, p.z));
  // jump: tap = v0, hold adds holdAccel up to holdMax
  if (inp.jumpDown && p.grounded && !lockMove) {
    p.grounded = false; p.vy = JUMP.v0; p.jumpT = 0;
    p.mover.stamina = Math.max(0, p.mover.stamina - JUMP.staminaCost);
    ev && ev.push('jump');
  }
  if (!p.grounded) {
    if (inp.jumpHeld && p.jumpT >= 0 && p.jumpT < JUMP.holdMax && p.vy > 0) p.vy += JUMP.holdAccel * dt;
    p.jumpT += dt;
    p.vy -= JUMP.gravity * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) { p.y = 0; p.vy = 0; p.grounded = true; p.jumpT = -1; ev && ev.push('land'); }
  }
  p.aimX = inp.aimX || 0;
  if (p.lockT > 0) p.lockT -= dt;
  if (p.swingAnim > 0) p.swingAnim = Math.max(0, p.swingAnim - dt);
  let started = false;
  if (p.swingT > 0) {
    p.swingT -= dt;
    if (p.swingT <= 0) { p.swingT = 0; p.swing = null; p.lockT = SWING.whiffPenalty; ev && ev.push('whiff'); }
  } else if ((inp.swing || p.bufT > 0) && p.lockT <= 0) {
    const s = inp.swing || p.buf; p.buf = null; p.bufT = 0;
    p.swing = { x: s.x, y: s.y };
    p.swingT = SWING.active; p.swingAnim = 0.35; started = true;
    p.swingVec = p.swing; p.lastSwingKind = null;     // view picks the swing pose from these
  }
  // a release while locked out (after a whiff) is remembered for SWING.buffer s
  if (inp.swing && !started && p.lockT > 0) { p.buf = { x: inp.swing.x, y: inp.swing.y }; p.bufT = SWING.buffer; }
  else if (p.bufT > 0) { p.bufT -= dt; if (p.bufT <= 0) p.buf = null; }
  return started;
}

// A swing connected: close the window without the whiff lock.
export function connect(p) { p.swingT = 0; p.swing = null; }

export function spendStamina(p, n) { p.mover.stamina = Math.max(0, Math.min(STAMINA.max, p.mover.stamina - n)); }

export const NO_INPUT = Object.freeze({ mx: 0, mz: 0, aimX: 0, swing: null, jumpDown: false, jumpHeld: false });
