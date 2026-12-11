// Pure ground movement (docs/spec/game.md Controls). No three.js; unit-tested.
// Intent: {mx, mz} in world metres-direction, magnitude 0..1 (stick deflection).
import { MOVE, CONTROL, STAMINA } from '../config.js';

export function createMover() {
  return { vx: 0, vz: 0, speed: 0, dirX: 0, dirZ: -1, warm: 0, stamina: STAMINA.max, sprinting: false };
}

const BRAKE_DECEL = MOVE.run / MOVE.brakeTime;
const FLIP_COS = Math.cos(CONTROL.squeakFlipDeg * Math.PI / 180);

// Advances one fixed step. `mods` = skill multipliers {runSpeed}. Pushes sound events into `ev` (array) if given.
export function stepMove(m, mx, mz, dt, mods, ev) {
  const mag = Math.min(1, Math.hypot(mx, mz));
  const runMul = mods?.runSpeed ?? 1;
  if (mag < CONTROL.leftDeadZone) {
    // brake: stop within MOVE.brakeTime from run speed
    if (m.speed > CONTROL.squeakBrakeSpeed && ev && !m.braking) ev.push('brakeSqueak');
    m.braking = m.speed > 0;
    m.speed = Math.max(0, m.speed - BRAKE_DECEL * dt);
    m.warm = 0; m.sprinting = false;
  } else {
    m.braking = false;
    const dx = mx / mag, dz = mz / mag;
    if (m.speed < MOVE.movingThreshold) {
      if (m.warm <= 0) m.warm = MOVE.warmup;      // fresh start from standstill
    } else if (m.speed > CONTROL.squeakBrakeSpeed && dx * m.dirX + dz * m.dirZ < FLIP_COS && ev) {
      ev.push('flipSqueak');
    }
    m.dirX = dx; m.dirZ = dz;                    // instant redirect, magnitude kept
    m.sprinting = mag >= CONTROL.sprintAt;
    let top = m.sprinting ? MOVE.run : MOVE.walk + (MOVE.run * CONTROL.runFrac - MOVE.walk) * Math.min(1, (mag - CONTROL.leftDeadZone) / (CONTROL.sprintAt - CONTROL.leftDeadZone));
    if (m.stamina <= 0) top = Math.min(top, MOVE.run * CONTROL.lowStaminaMul);
    top *= runMul;
    if (m.warm > 0) {
      m.warm -= dt;
      m.speed = MOVE.walk * runMul;
    } else if (m.speed < top) m.speed = Math.min(top, m.speed + MOVE.accel * dt);
    else m.speed = Math.max(top, m.speed - BRAKE_DECEL * dt);
  }
  if (m.sprinting && m.speed > 0) m.stamina = Math.max(0, m.stamina - MOVE.sprintDrain * dt);
  else m.stamina = Math.min(STAMINA.max, m.stamina + STAMINA.regen * dt);
  m.vx = m.dirX * m.speed; m.vz = m.dirZ * m.speed;
  return m;
}
