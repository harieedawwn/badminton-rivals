// Bot AI (docs/spec/game.md "Bot AI"). Outputs the same stick intents a human makes; no physics shortcuts.
import { BOT, BOT_AI, CHAR, CONTROL, RALLY, MATCH, COURT, SWING } from '../config.js';
import { sample, timeAtHeight, isIn } from '../physics/shuttle.js';
import { hitCenter } from './player.js';

export function createBot(side, level = 'Dễ', rng, opts = {}) {
  const L = { ...BOT.levels[level] };
  if (opts.smashRateMul) L.smashRate *= opts.smashRateMul;   // `Robot` skill: safe clears
  const dz = side === 0 ? -1 : 1;                              // towards the net/opponent
  const home = [BOT_AI.homeX, -dz * RALLY.baseZ];
  const inp = { mx: 0, mz: 0, aimX: 0, swing: null, jumpDown: false, jumpHeld: false };
  const pos = [0, 0, 0], hc = [0, 0, 0];
  let planFor = -1, plan = null;

  function makePlan(st) {
    const tr = st.traj, land = tr.land;
    const me = st.players[side];
    const willBeIn = isIn(land, side === 0 ? 0 : 1);
    const outBy = Math.max(Math.abs(land[0]) - COURT.singlesHalfWidth, Math.abs(land[1]) - COURT.halfLen);
    if (!willBeIn && outBy > 0.25 && rng.next() > L.error * 0.6) return { leave: true };
    const deep = Math.abs(land[1]) > 4.6;
    const smash = tr.apexY > 2.6 && !deep && rng.next() < L.smashRate;
    const h = smash ? BOT_AI.jumpSmashH + 0.65 : CHAR.baseContactH + 0.2;
    let tHit = timeAtHeight(tr, h, st.t);
    if (tHit >= tr.tLand - 1e-6) tHit = Math.max(st.t, tr.tLand - 0.05);
    sample(tr, tHit, pos);
    const jitter = L.error * 0.12;
    const tx = pos[0] + rng.gauss() * jitter, tz = pos[2] - CONTROL.forwardOffset * dz + rng.gauss() * jitter;
    const a = rng.range(-0.75, 0.75);
    let shot;
    if (smash) shot = { x: a, y: -1 };
    else if (pos[1] < 0.8) shot = rng.next() < 0.6 ? { x: a, y: 0.9 } : { x: a * 0.15, y: 0.1 };
    else if (Math.abs(me.z) > 4.4 || deep) shot = rng.next() < 0.65 ? { x: a, y: 0.6 + 0.4 * rng.next() } : { x: a * 0.15, y: 0.12 };
    else { const r = rng.next(); shot = r < 0.4 ? { x: a, y: -0.75 } : r < 0.75 ? { x: a, y: 0.8 } : { x: a * 0.15, y: 0.1 }; }
    return { tx, tz, tHit, smash, shot, jumped: false };
  }

  function moveTo(me, tx, tz, precise) {
    const dx = tx - me.x, dzz = tz - me.z, d = Math.hypot(dx, dzz);
    if (d < (precise ? 0.06 : 0.2)) { inp.mx = 0; inp.mz = 0; return; }
    const mag = d > 1.6 ? 1 : Math.min(0.8, Math.max(CONTROL.leftDeadZone + 0.05, d / 0.45));
    inp.mx = dx / d * mag; inp.mz = dzz / d * mag;
  }

  return {
    level, L,
    think(rally) {
      const st = rally.state, me = st.players[side];
      me.mods.runSpeed = L.speed; me.aimErr = L.error * 0.5;
      inp.swing = null; inp.jumpDown = false; inp.aimX = 0;
      if (st.phase === 'serve') {
        moveTo(me, me.x, me.z, false);
        if (st.score.server === side && st.phaseT > MATCH.serveDelay + 0.35) {
          inp.swing = rng.next() < 0.45 ? { x: rng.range(-0.5, 0.5), y: 1 } : { x: 0, y: -0.15 };
        }
        inp.jumpHeld = false; return inp;
      }
      if (st.phase !== 'flight') { inp.mx = 0; inp.mz = 0; inp.jumpHeld = false; return inp; }
      if (st.lastHitter === side) { planFor = -1; plan = null; moveTo(me, home[0], home[1], false); inp.jumpHeld = false; return inp; }
      if (st.t < L.react) return inp;                          // still reading the shot: keep drifting
      if (planFor !== st.hits) { planFor = st.hits; plan = makePlan(st); }
      if (plan.leave) { moveTo(me, home[0], home[1], false); return inp; }
      moveTo(me, plan.tx, plan.tz, true);
      if (plan.smash && !plan.jumped && plan.tHit - st.t <= 0.42) { inp.jumpDown = true; plan.jumped = true; }
      inp.jumpHeld = plan.jumped && !me.grounded;
      // release when the shuttle will be inside the hit sphere a moment from now
      if (me.swingT <= 0 && me.lockT <= 0) {
        hitCenter(me, hc);
        const lead = SWING.active * 0.35;
        const p = rally.sampleAhead(lead, pos);
        if (p && Math.hypot(p[0] - hc[0], p[1] - hc[1], p[2] - hc[2]) <= CHAR.reach * 0.85 && st.t + lead < st.traj.tLand) {
          inp.swing = plan.shot;
        }
      }
      return inp;
    },
  };
}
