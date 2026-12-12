// P13: whiff rate of a scripted player (≤ 0.25 m lateral offset, ±0.08 s timing jitter) before vs after the forgiveness numbers.
import { it, expect } from 'vitest';
import fs from 'fs';
import { CHAR, SWING } from '../src/config.js';
import { createRally } from '../src/game/rally.js';
import { hitCenter, NO_INPUT } from '../src/game/player.js';
import { trajectory } from '../src/physics/shuttle.js';
import { createRng } from '../src/game/rng.js';
import { solveShot } from '../src/game/shots.js';

const DT = 1 / 120;
function whiffRate() {
  const rng = createRng(7); let whiffs = 0, N = 300;
  for (let n = 0; n < N; n++) {
    const rally = createRally({ seed: 5 }), st = rally.state, me = st.players[0];
    me.x = (rng.next() * 2 - 1) * 0.25; me.z = 4;
    const shot = solveShot({ kind: 'drive', side: 1, contact: [0.3, 1.4, -3], power: 0.5, aimX: 0, q: 1 }, createRng(1), {}, st).shot;
    st.phase = 'flight'; st.shot = shot; st.traj = trajectory(shot); st.t = 0; st.lastHitter = 1;
    const swingAt = 0.80 - 0.10 + (rng.next() * 2 - 1) * 0.08 - 0.12 * rng.next();   // jittered release, tends a bit early
    let hit = false;
    for (let i = 0; i < 400 && st.phase === 'flight'; i++) {
      const go = st.t >= swingAt && me.swingT <= 0 && me.lockT <= 0 && !hit && st.t < swingAt + 0.3;
      const ev = rally.step(DT, [go ? { ...NO_INPUT, swing: { x: 0, y: 0.5 } } : NO_INPUT, NO_INPUT]);
      if (ev.some((e) => e.type === 'hit')) { hit = true; break; }
    }
    if (!hit) whiffs++;
  }
  return whiffs / N;
}
it('whiff rate drops', () => {
  const nw = { r: CHAR.reach, h: CHAR.hitHalfH, a: CHAR.hitAirExtra, act: SWING.active, mm: SWING.magnetMul };
  CHAR.reach = 0.62; CHAR.hitHalfH = 0; CHAR.hitAirExtra = 0; SWING.active = 0.16; SWING.magnetMul = 1;
  const before = whiffRate();
  Object.assign(CHAR, { reach: nw.r, hitHalfH: nw.h, hitAirExtra: nw.a }); SWING.active = nw.act; SWING.magnetMul = nw.mm;
  const after = whiffRate();
  fs.writeFileSync('/tmp/whiff.txt', `before ${before.toFixed(3)} after ${after.toFixed(3)}`);
  expect(after).toBeLessThanOrEqual(before);
});
