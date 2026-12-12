// Swing → ShotIntent → Shot (docs/spec/game.md Hitting, docs/spec/skills.md Architecture).
// Pure: no three.js. Skills plug in through hooks.modifyIntent / hooks.modifyShot only.
import { SHOTS, SWING, CONTROL, RING, COURT, COURT_HALF_LEN } from '../config.js';
import { solveBySpeed, solveByElevation, trajectory } from '../physics/shuttle.js';

// Release vector in the player's local frame: x = right, y = towards the net. mag 0..1.
export function classifySwing(sx, sy, contactH, serve = false) {
  const mag = Math.min(1, Math.hypot(sx, sy));
  const upCos = Math.cos(CONTROL.upConeDeg * Math.PI / 180);
  const up = mag >= SWING.deadZone && sy / mag >= upCos;
  if (serve) return up ? 'serveHigh' : 'serveShort';
  if (mag < SWING.deadZone) return 'drop';
  if (up) return 'clear';
  if (contactH >= CONTROL.smashMinH && mag >= CONTROL.smashMinPull && sy < 0) return 'smash';
  return 'drive';
}

// Feet distance to the predicted landing point → power factor q (1 … 0.6).
export function powerFactor(dist) {
  if (dist <= RING.fullPowerAt) return 1;
  if (dist >= RING.weakAt) return 0.6;
  return 1 - 0.4 * (dist - RING.fullPowerAt) / (RING.weakAt - RING.fullPowerAt);
}

const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

// intent: {kind, power 0..1, aimX −1..1 (local), contact [x,y,z], side, q, aimErr (extra σ, m)}
// Returns {shot, traj, intent}.
export function solveShot(intent, rng, hooks = {}, ctx = {}) {
  if (hooks.modifyIntent) intent = hooks.modifyIntent(intent, ctx) || intent;
  const { kind, side, contact } = intent;
  const q = intent.q ?? 1;
  const dirZ = side === 0 ? -1 : 1;           // towards the opponent
  const mirror = side === 0 ? 1 : -1;         // local x → world x
  const r = SHOTS[kind];
  const sigma = (1 - q) * 0.8 + (intent.aimErr || 0);
  const errX = sigma ? rng.gauss() * sigma : 0, errZ = sigma ? rng.gauss() * sigma : 0;
  let tx, depth;
  if (kind === 'serveHigh' || kind === 'serveShort') {
    // diagonal court: opposite x sign of the server, keep inside the box
    const sgn = Math.sign(contact[0]) || mirror;
    const off = Math.max(0.35, Math.min(2.2, 1.25 + intent.aimX * 0.9 * -sgn * mirror));
    tx = -sgn * off;
    depth = lerp(r.depth[0], r.depth[1], intent.power);
    // Void square court: keep serves inside the (shorter) service box
    const ss = COURT.shortService;
    depth = ss + (depth - ss) * (COURT.halfLen - ss) / (COURT_HALF_LEN - ss);
  } else {
    tx = -intent.aimX * CONTROL.aimX * mirror;   // mirrored diagonal aim: drag right → shuttle goes LEFT (upgrade2 §4)
    const p = kind === 'drop' ? intent.power / SWING.deadZone : intent.power;
    depth = lerp(r.depth[0], r.depth[1], p);
    if (kind !== 'drop') depth *= q;
    depth *= COURT.halfLen / COURT_HALF_LEN;    // Void: 1 on the normal court
  }
  tx += errX;
  depth = Math.max(0.4, depth + errZ);
  // Void square court: every shot (any skill, any power error) targets inside the current bounds
  const squeezed = COURT.halfLen < COURT_HALF_LEN;
  const maxZ = COURT.halfLen - 0.3, maxX = COURT.singlesHalfWidth - 0.2;
  if (squeezed) { depth = Math.min(depth, maxZ); tx = Math.max(-maxX, Math.min(maxX, tx)); }
  const inside = (t) => !squeezed || (Math.abs(t.land[1]) <= maxZ + 0.25 && Math.abs(t.land[0]) <= maxX + 0.25);
  const opts = { type: kind.startsWith('serve') ? 'serve' : kind, by: side, visualAnimation: kind };
  if (intent.gravity) opts.gravity = intent.gravity;
  let shot, traj;
  if (kind === 'smash') {
    let speed = lerp(r.speed[0], r.speed[1], intent.power) * (0.7 + 0.3 * q);
    for (let d = depth, n = 0; ; d += 0.5, n++) {   // push the target deeper until the line clears the net
      shot = solveByElevation(contact, [tx, dirZ * Math.min(d, squeezed ? maxZ : d)], speed, opts);
      traj = trajectory(shot);
      if (squeezed && !traj.hitNet && !inside(traj) && n < 12) { speed *= 0.85; d -= 0.5; continue; }   // Void: too fast for the small court
      if (!traj.hitNet || d > COURT.halfLen) break;
    }
  } else {
    let elev = r.elev;
    for (let i = 0; i < (squeezed ? 14 : 7); i++, elev += 5) {  // forgiving lift over the net, like a real wrist flick
      shot = solveBySpeed(contact, [tx, dirZ * depth], elev, r.speedCap, opts);
      traj = trajectory(shot);
      if (!traj.hitNet && inside(traj)) break;
    }
  }
  if (hooks.modifyShot) { const s2 = hooks.modifyShot(shot, ctx); if (s2 && s2 !== shot) { shot = s2; traj = trajectory(shot); } }
  return { shot, traj, intent };
}

export function speedOf(shot) { const v = shot.v0; return Math.hypot(v[0], v[1], v[2]); }
