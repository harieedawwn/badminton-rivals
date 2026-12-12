// Procedural animation: animate(char, state, t). Visual only — never read by physics.
// state: { speed=0, dirX=0, dirZ=-1 (unit move dir in char space, -z = toward net), brake=false,
//          jump: null|'up'|'hold'|'land', jumpPhase 0..1, swing: null|'drop'|'clear'|'drive'|'smash'|'serve', phase 0..1 }
// Arm convention: +x rotation swings forward (-z), +z abducts outward on the right arm.
import { MOVE } from '../../config.js';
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
// right elbow bend (rad, + = forearm forward) per swing: wound up, near straight at contact (0.42), relaxed after
const ELBOW = {
  smash: [[0, 1.5], [0.42, 0.12], [1, 0.5]], clear: [[0, 1.4], [0.42, 0.15], [1, 0.5]], drop: [[0, 0.9], [0.42, 0.3], [1, 0.4]],
  drive: [[0, 1.1], [0.42, 0.25], [1, 0.45]], serve: [[0, 0.6], [0.42, 0.2], [1, 0.35]],
};
const TH = 0.164, SH = 0.176, ANK = 0.10;                          // thigh, shin, ankle height (body.js RIG)
function sampleKeys(keys, p) {
  p = clamp(p, 0, 1);
  let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], k = sm(clamp((p - a[0]) / (b[0] - a[0] || 1), 0, 1));
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
}

// ---- run cycle (pure, unit-tested): stride from speed, capped cadence, small bob ----
export const RUN_ANIM = { stride: 1.95, maxCadence: 2.8, bob: 0.025, pelvis: 8 * Math.PI / 180, lean: 8 * Math.PI / 180 };
export const runCadence = (speed) => Math.min(RUN_ANIM.maxCadence, Math.max(0, speed) / RUN_ANIM.stride);   // cycles / s (one cycle = 2 steps)
export const runBob = (speed, phase) => RUN_ANIM.bob * clamp(speed / MOVE.run, 0, 1) * Math.abs(Math.sin(phase));   // metres, hips
// `Kiểu động tác` (visual only): arm swing, lean, swing snap
export const ANIM_STYLES = { natural: { arm: 1, lean: 1, snap: 1 }, dynamic: { arm: 1.3, lean: 1.3, snap: 1.25 }, gentle: { arm: 0.7, lean: 0.7, snap: 0.85 } };
let style = ANIM_STYLES.natural;
export function setAnimStyle(name) { style = ANIM_STYLES[name] || ANIM_STYLES.natural; }
// critically-damped smoothing of a.s[key] toward target (ω rad/s)
function cd(a, key, target, w, dt) {
  const s = a.s || (a.s = {}), o = s[key] || (s[key] = { x: target, v: 0 });
  const acc = w * w * (target - o.x) - 2 * w * o.v;
  o.v += acc * dt; o.x += o.v * dt; return o.x;
}

export function animate(ch, st = {}, t = 0) {
  const J = ch.joints, a = ch.anim;
  const dt = a.t == null ? 0 : clamp(t - a.t, 0, 0.1); a.t = t;
  if (st.swing && style.snap !== 1) st = { ...st, phase: Math.min(1, (st.phase ?? 0) * style.snap) };
  const speed = st.speed || 0, dx = st.dirX || 0, dz = st.dirZ ?? -1, moving = speed > 0.15;
  const run = clamp(speed / MOVE.run, 0, 1.15);
  const accel = dt > 0 ? (speed - (a.lastSpeed ?? speed)) / dt : 0; a.lastSpeed = speed;
  a.phase += dt * (2 * Math.PI) * (moving ? runCadence(speed) : 0);
  const sw = Math.sin(a.phase);
  const amp = cd(a, 'amp', moving ? (speed < 2.2 ? 0.38 : 0.45 + run * 0.4) : 0, 14, dt);   // eased in / out, never snaps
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
  // forward lean up to 8° eased by acceleration; brake leans back
  const leanT = clamp((st.brake ? -1.0 : 0.55) * run * 0.28 + clamp(accel, -30, 30) * 0.004, -RUN_ANIM.lean * 1.5, RUN_ANIM.lean) * style.lean;
  const rLean = cd(a, 'lean', moving ? leanT : 0, 9, dt);
  let sx = dz * rLean, sy = moving ? RUN_ANIM.pelvis * run * Math.sin(a.phase) * -dz : 0, sz = dx * rLean * 0.8;
  if (!moving) sx = 0.06 + Math.sin(t * 2.6) * 0.012;                // ready stance: slight forward lean + breathing

  // ---- arms ----
  let aRx = 0.9, aRz = 0.22, aLx = 0.35, aLz = -0.55, racketPitch = -0.7, twist = 0;
  if (moving) {
    aLx += -amp * sw * -dz * 0.8 * style.arm; aRx += amp * sw * -dz * 0.25 * style.arm;
  }
  if (air && !st.swing) { aRx = 2.4; aRz = 0.5; racketPitch = 1.0; aLx = 2.0; aLz = -0.3; }
  if (st.swing && SWINGS[st.swing]) {
    const [th, z, phi, tw, ln, lth] = sampleKeys(SWINGS[st.swing], st.phase ?? 0);
    aRx = th; aRz = z; racketPitch = phi; twist = tw; sx = ln; aLx = lth; aLz = -0.35;
  }
  // ---- elbows / knees (visual only; P13 owns the feel) ----
  let eR = 0.35, eL = 0.4, kBase = moving ? 0.25 + run * 0.15 : 0.32;
  if (moving) { eL = 0.55 + run * 0.6; eR = 0.45 + run * 0.25; }
  if (air && !st.swing) { eR = 0.9; eL = 0.7; }
  if (st.swing && SWINGS[st.swing]) eR = sampleKeys(ELBOW[st.swing] || ELBOW.drive, st.phase ?? 0)[0];
  // ---- jump / land / brake ----
  let hipsDrop = 0, tuck = 0;
  if (st.jump === 'up' || st.jump === 'hold') tuck = st.jump === 'hold' ? 0.55 : 0.4 * sm(clamp(st.jumpPhase ?? 1, 0, 1));
  if (st.jump === 'land') { const k = Math.sin(clamp(st.jumpPhase ?? 0, 0, 1) * Math.PI); hipsDrop = k * 0.05; sx += k * 0.25; kBase += k * 0.6; }
  if (st.brake && !air) { kBase += 0.2; }
  if (st.swing && !air) kBase += 0.25 * Math.sin(clamp((st.phase ?? 0) / 0.6, 0, 1) * Math.PI);   // knees flex on contact
  if (tuck) { lx = Math.max(lx, 0) + tuck * 0.9; rx = rx - tuck * 0.6; ly = 0; }
  if (!moving && !air) { lx += 0.14; rx += 0.14; }                    // ready stance: knees forward, hips back
  // knee bends more on the trailing leg (thigh behind the body) and when tucked
  const kneeOf = (thigh) => kBase + Math.max(0, -thigh) * 1.3 + tuck * 1.6;
  const kL = kneeOf(lx), kR = kneeOf(rx);

  J.legL.rotation.set(lx, ly, lz); J.legR.rotation.set(rx, ry, rz);
  J.kneeL.rotation.set(-kL, 0, 0); J.kneeR.rotation.set(-kR, 0, 0);
  J.footL.rotation.set((kL - lx) * 0.75, 0, -lz * 0.6); J.footR.rotation.set((kR - rx) * 0.75, 0, -rz * 0.6);
  // keep the lowest foot on the ground when grounded (hips follow the leg chain), plus crouch
  const ext = (t, k, z) => (TH * Math.cos(t) + SH * Math.cos(t - k)) * Math.cos(z) + ANK;
  J.hips.position.y = air ? 0.44 : Math.max(ext(lx, kL, lz), ext(rx, kR, rz)) - hipsDrop - (moving ? runBob(speed, a.phase) : 0.012 * Math.sin(t * 2.6));
  J.spine.rotation.set(sx, twist + sy, sz);
  J.head.rotation.set(-sx * 0.45, -twist * 0.5, -sz * 0.4);
  J.shoulderR.rotation.set(aRx, 0, aRz);
  J.shoulderL.rotation.set(aLx, 0, aLz);
  J.elbowR.rotation.set(eR, 0, 0); J.elbowL.rotation.set(eL, 0, 0);
  J.hand.rotation.set(racketPitch - aRx - eR, 0, 0);
}
