// Procedural animation: animate(char, state, t). Visual only — never read by physics.
// state: { speed=0, dirX=0, dirZ=-1 (unit move dir in char space, -z = toward net), brake=false,
//          jump: null|'up'|'hold'|'land', jumpPhase 0..1, swing: null|'drop'|'clear'|'drive'|'smash'|'serve', phase 0..1 }
// Arm convention: +x rotation swings forward (-z), +z abducts outward on the right arm.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;

// keys: [phase, shoulder pitch θ, abduction z, racket absolute pitch φ (0 = tip up, -π/2 = forward), torso twist y, torso lean x, left arm θ]
const SWINGS = {
  smash: [[0, 2.7, 0.55, 1.5, -0.55, 0.28, 2.3], [0.42, 3.0, 0.12, -0.25, 0.05, -0.12, 1.6], [0.6, 2.2, 0.1, -1.4, 0.4, -0.45, 0.9], [1, 1.1, 0.15, -2.5, 0.5, -0.55, 0.5]],
  clear: [[0, 2.6, 0.7, 1.7, -0.6, 0.35, 2.1], [0.42, 3.05, 0.2, 0.15, 0.0, 0.18, 1.8], [0.6, 2.4, 0.15, -1.0, 0.35, -0.1, 1.2], [1, 1.2, 0.2, -2.2, 0.5, -0.3, 0.6]],
  drop: [[0, 0.9, 0.3, 0.7, -0.15, 0, 0.4], [0.42, 1.55, 0.2, -1.55, 0.1, -0.12, 0.5], [1, 1.75, 0.2, -1.8, 0.18, -0.2, 0.5]],
  drive: [[0, 1.3, 1.35, 0.4, -0.75, 0, 0.5], [0.42, 1.55, 0.7, -1.3, 0.1, 0, 0.5], [0.65, 1.5, 0.55, -1.5, 0.45, -0.05, 0.5], [1, 1.3, 0.4, -1.2, 0.6, 0, 0.5]],
  serve: [[0, 0.35, 0.25, 0.5, -0.2, 0.05, 1.1], [0.42, 1.25, 0.2, -1.05, 0.1, -0.08, 0.8], [1, 1.7, 0.25, -1.6, 0.2, -0.15, 0.5]],
};
function sampleKeys(keys, p) {
  p = clamp(p, 0, 1);
  let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], k = sm(clamp((p - a[0]) / (b[0] - a[0] || 1), 0, 1));
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
}

export function animate(ch, st = {}, t = 0) {
  const J = ch.joints, a = ch.anim;
  const dt = a.t == null ? 0 : clamp(t - a.t, 0, 0.1); a.t = t;
  const speed = st.speed || 0, dx = st.dirX || 0, dz = st.dirZ ?? -1, moving = speed > 0.15;
  const run = clamp(speed / 4.3, 0, 1.15);
  a.phase += dt * (2 * Math.PI) * (moving ? 1.1 + speed * 0.55 : 0);
  const sw = Math.sin(a.phase), amp = moving ? (speed < 2.2 ? 0.38 : 0.45 + run * 0.4) : 0;
  const air = st.jump === 'up' || st.jump === 'hold';

  // ---- legs ----
  let lx = 0, ly = 0, rx = 0, ry = 0;
  const splay = air ? 0.06 : 0.2 - run * 0.1;                       // wide ready stance narrows when running
  let lz = -splay, rz = splay;
  if (moving && !air) {
    rx = amp * sw * -dz; lx = -rx;
    rz += amp * sw * dx * 0.9; lz -= amp * sw * dx * 0.9;
  }
  // spine lean: forward into a run (rotX<0), back on brake; sideways into lateral moves
  const rLean = (st.brake ? -1.0 : 0.55) * run * 0.28;
  let sx = dz * rLean, sy = 0, sz = dx * rLean * 0.8;
  if (!moving) sx = 0.06 + Math.sin(t * 2.6) * 0.012;                // ready stance: slight forward lean + breathing

  // ---- arms ----
  let aRx = 0.9, aRz = 0.22, aLx = 0.35, aLz = -0.55, racketPitch = -0.7, twist = 0;
  if (moving) {
    aLx += -amp * sw * -dz * 0.8; aRx += amp * sw * -dz * 0.25;
  }
  if (air && !st.swing) { aRx = 2.4; aRz = 0.5; racketPitch = 1.0; aLx = 2.0; aLz = -0.3; }
  if (st.swing && SWINGS[st.swing]) {
    const [th, z, phi, tw, ln, lth] = sampleKeys(SWINGS[st.swing], st.phase ?? 0);
    aRx = th; aRz = z; racketPitch = phi; twist = tw; sx = ln; aLx = lth; aLz = -0.35;
  }
  // ---- jump / land / brake ----
  let hipsDrop = 0, tuck = 0;
  if (st.jump === 'up' || st.jump === 'hold') tuck = st.jump === 'hold' ? 0.55 : 0.4 * sm(clamp(st.jumpPhase ?? 1, 0, 1));
  if (st.jump === 'land') { const k = Math.sin(clamp(st.jumpPhase ?? 0, 0, 1) * Math.PI); hipsDrop = k * 0.09; sx += k * 0.25; }
  if (st.brake && !air) { hipsDrop += 0.02; }
  if (tuck) { lx = Math.max(lx, 0) + tuck * 0.9; rx = rx - tuck * 0.6; ly = 0; }

  J.legL.rotation.set(lx, ly, lz); J.legR.rotation.set(rx, ry, rz);
  // keep the lowest foot on the ground when grounded (hips follow the leg geometry), plus crouch
  const leg = 0.44;
  const drop = (r) => leg * (1 - Math.cos(r.x) * Math.cos(r.z));
  J.hips.position.y = air ? 0.44 : 0.44 - Math.min(drop(J.legL.rotation), drop(J.legR.rotation)) - hipsDrop - (moving ? Math.abs(sw) * 0.012 * run : 0.012 * Math.sin(t * 2.6));
  J.spine.rotation.set(sx, twist + sy, sz);
  J.head.rotation.set(-sx * 0.45, -twist * 0.5, -sz * 0.4);
  J.shoulderR.rotation.set(aRx, 0, aRz);
  J.shoulderL.rotation.set(aLx, 0, aLz);
  J.hand.rotation.set(racketPitch - aRx, 0, 0);
}
