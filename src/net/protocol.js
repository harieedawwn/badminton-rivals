// Wire format + helpers shared by both peers. Messages are plain JSON {k, ...}; each device sends in its OWN frame
// (it is the near side 0) and the receiver mirrors: (x, y, z) → (−x, y, −z), side → 1 − side, score reversed.
import { NET } from './config.js';

// Build id: the hashed bundle name in production, 'dev' otherwise. ?build= overrides (tests).
const m = String(import.meta.url).match(/-([\w-]{6,})\.js/);
export const BUILD = new URLSearchParams(globalThis.location ? location.search : '').get('build') || (m ? m[1] : 'dev');

export function makeCode(rand = Math.random) {
  let s = '';
  for (let i = 0; i < NET.codeLen; i++) s += NET.codeChars[Math.floor(rand() * NET.codeChars.length)];
  return s;
}
export const cleanCode = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, NET.codeLen);
export const validCode = (c) => c.length === NET.codeLen && [...c].every((ch) => NET.codeChars.includes(ch));

export const mirrorV = (v) => [-v[0], v[1], -v[2]];
export function mirrorShot(s) {
  return { ...s, p0: mirrorV(s.p0), v0: mirrorV(s.v0), flags: { ...s.flags }, by: 1 - (s.by ?? 0) };
}
export function packShot(s) {
  return { p0: [...s.p0], v0: [...s.v0], drag: s.drag, gravity: s.gravity, gravityAfterApexMul: s.gravityAfterApexMul,
    flags: { ...s.flags }, type: s.type, visualAnimation: s.visualAnimation, by: s.by ?? 0 };
}

// Avatar snapshot (unreliable channel, 20 Hz).
export function packSnap(p, t) {
  const m = p.mover;
  return { k: 's', t, x: p.x, y: p.y, z: p.z, vy: p.vy, jt: p.jumpT, g: p.grounded ? 1 : 0, vx: m.vx, vz: m.vz, sp: m.speed,
    dx: m.dirX, dz: m.dirZ, br: m.braking ? 1 : 0, sa: p.swingAnim, sk: p.lastSwingKind, sv: p.swingVec ? [p.swingVec.x, p.swingVec.y] : null,
    ax: p.aimX, st: m.stamina, sr: p.skillMods.reach, ss: p.skillMods.runSpeed };
}
// Write a (mirrored) snapshot onto the far player. a/b interpolated by f for continuous fields.
export function applySnap(p, a, b, f) {
  const L = (k) => a[k] + (b[k] - a[k]) * f;
  p.x = -L('x'); p.y = L('y'); p.z = -L('z'); p.vy = b.vy; p.jumpT = b.jt; p.grounded = !!b.g;
  const m = p.mover;
  m.vx = -L('vx'); m.vz = -L('vz'); m.speed = L('sp'); m.dirX = -b.dx; m.dirZ = -b.dz; m.braking = !!b.br; m.stamina = b.st;
  p.swingAnim = b.sa; p.lastSwingKind = b.sk; p.swingVec = b.sv ? { x: b.sv[0], y: b.sv[1] } : null; p.aimX = b.ax;
  p.skillMods.reach = b.sr ?? 1; p.skillMods.runSpeed = b.ss ?? 1;
}
