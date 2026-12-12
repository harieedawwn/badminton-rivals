// Rally state machine: serve → flight → point → serve … → over. Pure (no three.js, no DOM), fixed step.
// Events are pushed to `ev` as {type, ...}: hit, whiff, callout {key}, point {side}, land, serve, over, sfx {name}.
import { MATCH, RALLY, CHAR, SWING, RING, STAMINA, CONTROL, COURT, COURT_HALF_LEN } from '../config.js';
import { sample, isIn, trajectory } from '../physics/shuttle.js';
import { createPlayer, placePlayer, stepPlayer, hitCenter, connect, spendStamina, NO_INPUT } from './player.js';
import { classifySwing, powerFactor, solveShot, speedOf } from './shots.js';
import { createScore, pointTo, serveCourtSign, serveIn, atGamePoint, isWon as isWonSide } from './rules.js';
import { createRng } from './rng.js';

// Online (src/net): `remote` = the side another device simulates. Its hits arrive via applyShot, its outcomes via
// applyPoint; `canJudge(st)` may hold the landing of shots flying toward the remote side (defender-authoritative).
export function createRally({ winPoints = MATCH.winPoints, seed = 7, firstServer = 0, hooks = [{}, {}], serveDelay = MATCH.serveDelay, remote = -1, canJudge = null } = {}) {
  const st = {
    phase: 'serve', score: createScore(winPoints, firstServer),
    players: [createPlayer(0), createPlayer(1)],
    shot: null, traj: null, t: 0, lastHitter: -1, isServe: false,
    phaseT: 0, shuttle: [0, 0, 0], shuttleVisible: true,
    ring: { x: 0, z: 0, r: RING.maxR, visible: false, t0: 1 },
    rallyCount: 0, hits: 0,
  };
  const rng = createRng(seed);
  const hc = [0, 0, 0], sp = [0, 0, 0];
  let ev = [];
  const emit = (type, data) => ev.push(data ? { type, ...data } : { type });

  function resetForServe() {
    const s = st.score, sgn = serveCourtSign(s);
    const srv = st.players[s.server], rcv = st.players[1 - s.server];
    const zs = srv.side === 0 ? 1 : -1, k = COURT.halfLen / COURT_HALF_LEN;   // k < 1 on the Void court
    placePlayer(srv, sgn * RALLY.serveX, zs * RALLY.serveZ * k);
    placePlayer(rcv, -sgn * RALLY.serveX, -zs * RALLY.recvZ * k);
    srv.knocked = false; rcv.knocked = false;
    st.phase = 'serve'; st.phaseT = 0; st.shot = null; st.traj = null; st.t = 0;
    st.lastHitter = -1; st.ring.visible = false; st.shuttleVisible = true;
    heldShuttle();
  }
  function heldShuttle() {
    const srv = st.players[st.score.server];
    const zs = srv.side === 0 ? -1 : 1;
    st.shuttle[0] = srv.x + 0.22 * (srv.side === 0 ? 1 : -1); st.shuttle[1] = 0.95; st.shuttle[2] = srv.z + zs * 0.3;
  }

  function launch(res, p, kind, contactH) {
    st.shot = res.shot; st.traj = res.traj; st.t = 0; st.lastHitter = p.side; st.hits++;
    const recvSide = 1 - p.side, land = res.traj.land;
    const onRecv = recvSide === 0 ? land[1] > 0 : land[1] < 0;
    st.ring.visible = !res.shot.flags.hidePreview && onRecv && !res.traj.hitNet;
    st.ring.x = land[0]; st.ring.z = land[1]; st.ring.t0 = Math.max(0.2, res.traj.tLand);
    // the animator and callout follow the VISUAL animation (`Ảo ảnh` shows one shot, plays another)
    const vis = res.shot.visualAnimation || kind;
    p.lastSwingKind = vis;
    const jumping = !p.grounded && p.y > 0.15;
    kind = vis;
    const key = kind === 'smash' ? (jumping ? 'jumpSmash' : 'smash') : kind.startsWith('serve') ? null : kind;
    emit('hit', { side: p.side, kind, actual: res.shot.type, speed: speedOf(res.shot), q: res.intent.q, x: res.shot.p0[0], flags: res.shot.flags });
    if (contactH < CONTROL.saveBelow && !kind.startsWith('serve')) emit('callout', { key: 'save', side: p.side });
    else if (key) emit('callout', { key, side: p.side });
    if (kind === 'smash') spendStamina(p, STAMINA.smashCost);
  }

  function award(side, why) {
    st.phase = 'point'; st.phaseT = 0; st.ring.visible = false; st.lastPointSide = side;
    if (why) emit('callout', { key: why });
    const before = st.score.server;
    const out = pointTo(st.score, side);
    emit('point', { side, why, score: [...st.score.score] });
    for (const e of out) {
      if (e === 'gameOver') emit('over', { winner: side });
      else emit('callout', { key: e, delay: MATCH.pointPause * 0.6 });
    }
    if (st.score.over) st.phase = 'over';
    return before;
  }

  // Who wins the rally if the current shuttle lands untouched → [side, why].
  function outcome() {
    const tr = st.traj, land = tr.land, hitter = st.lastHitter, recv = 1 - hitter;
    if (tr.hitNet) return [recv, 'net'];
    const onHitterHalf = hitter === 0 ? land[1] > 0 : land[1] < 0;
    if (onHitterHalf) return [recv, null];
    if (st.isServe) return serveIn(land, hitter, serveCourtSign(st.score)) ? [hitter, null] : [recv, 'out'];
    return isIn(land, hitter === 0 ? 1 : 0) ? [hitter, null] : [recv, 'out'];
  }
  function judge() {
    const tr = st.traj;
    emit('land', { x: tr.land[0], z: tr.land[1], net: tr.hitNet });
    const [side, why] = outcome();
    return award(side, why);
  }

  // distance from point s to the vertical segment centred on c (half-height h)
  const capsuleDist = (s, c, h) => Math.hypot(s[0] - c[0], s[2] - c[2], Math.max(0, Math.abs(s[1] - c[1]) - h));
  const onSideOf = (p) => (p.side === 0 ? st.shuttle[2] > -0.3 : st.shuttle[2] < 0.3);
  function doHit(p, s, forced, magnet = false) {
    const contactH = st.shuttle[1];
    const kind = forced ? 'drive' : classifySwing(s.x, s.y, contactH);
    let q = forced ? 1 : powerFactor(Math.hypot(p.x - st.traj.land[0], p.z - st.traj.land[1]));
    if (magnet) q *= SWING.magnetQ;
    const contact = [st.shuttle[0], st.shuttle[1], st.shuttle[2]];
    const res = solveShot({ kind, side: p.side, contact, power: Math.min(1, Math.hypot(s.x, s.y)), aimX: s.x, swingY: s.y, q, aimErr: forced ? 0 : (p.aimErr || 0) + (magnet ? SWING.magnetErr : 0) }, rng, hooks[p.side], st);
    connect(p); st.isServe = false;
    launch(res, p, kind, contactH);
  }
  function knock(p) {
    connect(p); p.knocked = true; st.ring.visible = false;
    emit('knocked', { side: p.side });
    award(st.lastHitter, null);
  }

  // inputs: [near, far] input objects (see player.js). dt in game seconds.
  let prevD = Infinity;
  function step(dt, inputs) {
    ev = [];
    st.phaseT += dt;
    const srvSide = st.score.server;
    for (let i = 0; i < 2; i++) {
      const p = st.players[i];
      const inp = st.phase === 'over' ? NO_INPUT : (inputs[i] || NO_INPUT);
      const serving = st.phase === 'serve' && i === srvSide;
      const gated = serving && st.phaseT < serveDelay ? { ...inp, swing: null } : inp;
      const pe = [];
      const started = stepPlayer(p, (st.phase === 'serve' && !serving) ? { ...gated, swing: null } : gated, dt, pe, serving || st.phase === 'point');
      for (const name of pe) emit('sfx', { name, side: i });
      if (started && serving) {
        const s = p.swing, kind = classifySwing(s.x, s.y, 0.95, true);
        const contact = [st.shuttle[0], st.shuttle[1], st.shuttle[2]];
        const res = solveShot({ kind, side: i, contact, power: Math.min(1, Math.hypot(s.x, s.y)), aimX: s.x, swingY: s.y, q: 1 }, rng, hooks[i], st);
        connect(p); st.isServe = true; st.phase = 'flight'; st.rallyCount++;
        emit('serve', { side: i });
        launch(res, p, kind, contact[1]);
      }
    }
    if (st.phase === 'serve') { heldShuttle(); return ev; }
    if (st.phase === 'point') {
      if (st.phaseT >= MATCH.pointPause) resetForServe();
      return ev;
    }
    if (st.phase !== 'flight') return ev;
    st.t += dt; if (st.t <= dt) prevD = Infinity;
    sample(st.traj, st.t, st.shuttle);
    // hits: only the player who did not hit last, while their swing window is open
    const p = st.players[1 - st.lastHitter];
    if (p.side !== remote && p.swingT > 0 && !st.traj.hitNet && st.t < st.traj.tLand) {
      hitCenter(p, hc);
      const reach = CHAR.reach * (p.mods.reach || 1) * (p.skillMods.reach || 1);
      const d = capsuleDist(st.shuttle, hc, CHAR.hitHalfH + (p.grounded ? 0 : CHAR.hitAirExtra));
      // magnet zone: only fires once the shuttle starts receding or the window is about to close (a true hit wins first)
      const inMagnet = d > reach && d <= reach * SWING.magnetMul;
      const magnet = inMagnet && (d >= prevD || p.swingT <= dt * 1.5);
      prevD = d;
      if ((d <= reach || magnet) && onSideOf(p)) {
        // `Cầu lửa`: any normal hit on it knocks the racket away → point to the hitter
        if (st.shot.flags.unblockableByNormalHit) { knock(p); return ev; }
        doHit(p, p.swing, false, magnet);
        return ev;
      }
    }
    // ring shrinks from maxR to the sweet radius as time-to-land → 0
    if (st.ring.visible) {
      const f = Math.max(0, Math.min(1, (st.traj.tLand - st.t) / st.ring.t0));
      st.ring.r = RING.sweetR + (RING.maxR - RING.sweetR) * f;
    }
    if (st.t >= st.traj.tLand) {
      if (!canJudge || canJudge(st)) judge();
      else { st.t = st.traj.tLand; sample(st.traj, st.t, st.shuttle); }   // wait for the defender's decision
    }
    return ev;
  }

  resetForServe();
  return {
    state: st, step, rng,
    // true when the shuttle in flight will end the match if nobody touches it
    endsMatch() { if (st.phase !== 'flight' || !st.traj) return false; const [side] = outcome(); return atGamePoint(st.score, side); },
    restart(w = winPoints) { st.score = createScore(w, firstServer); st.rallyCount = 0; st.hits = 0; resetForServe(); },
    predictedLanding() { return st.traj ? st.traj.land : null; },
    hitCenter: (i, out) => hitCenter(st.players[i], out),
    // `Flash`: an auto return from wherever the player was teleported to (no reach test, not a normal hit).
    forceHit(side, swing) {
      if (side === remote) return false;
      if (st.phase !== 'flight' || st.lastHitter === side || st.traj.hitNet || st.t >= st.traj.tLand) return false;
      doHit(st.players[side], swing, true);
      return true;
    },
    // Online: a shot the remote side made (already in this device's frame). elapsed = game s since it left the racket.
    applyShot(shot, side, elapsed, isServe) {
      if (st.phase === 'over') return [];
      ev = [];
      if (st.phase !== 'flight' && !isServe) return ev;            // stale (rally already closed here)
      if (isServe) {
        if (st.phase !== 'serve') resetForServe();
        st.phase = 'flight'; st.rallyCount++; emit('serve', { side });
      }
      const p = st.players[side], traj = trajectory(shot);
      connect(p); st.isServe = !!isServe;
      launch({ shot, traj, intent: { q: 1 } }, p, shot.visualAnimation || shot.type || 'drive', shot.p0[1]);
      st.t = Math.max(0, Math.min(elapsed, traj.tLand));
      sample(traj, st.t, st.shuttle);
      return ev;
    },
    // Online: the defender (remote) decided the rally. knocked = `Cầu lửa` knocked its racket away.
    applyPoint(side, why, knocked) {
      ev = [];
      if (st.phase !== 'flight') return ev;
      if (knocked) { const p = st.players[1 - side]; connect(p); p.knocked = true; st.ring.visible = false; emit('knocked', { side: p.side }); award(side, null); }
      else { st.t = st.traj.tLand; sample(st.traj, st.t, st.shuttle); emit('land', { x: st.traj.land[0], z: st.traj.land[1], net: st.traj.hitNet }); award(side, why || null); }
      return ev;
    },
    // Online: adopt the defender's score after a point (both devices then agree even after a late message).
    setScore(score, server) {
      ev = [];
      const s = st.score; s.score[0] = score[0]; s.score[1] = score[1]; s.server = server;
      if (!s.over && (isWonSide(s, 0) || isWonSide(s, 1))) { s.over = true; s.winner = isWonSide(s, 0) ? 0 : 1; st.phase = 'over'; emit('over', { winner: s.winner }); }
      return ev;
    },
    sampleAhead(dtAhead, out = sp) { return st.traj ? sample(st.traj, st.t + dtAhead, out) : null; },
  };
}

