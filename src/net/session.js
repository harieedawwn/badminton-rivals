// One online match between two devices (docs/spec/online.md). Each device simulates itself as the near side 0 and
// the other device as the far side 1 (mirrored). Hitter-authoritative shots, defender-authoritative outcomes, skill
// events scheduled at a shared matchTime, chant judged on each device for its own player only.
import { SLOWMO } from '../config.js';
import { NET } from './config.js';
import { BUILD, mirrorShot, packShot, packSnap, applySnap } from './protocol.js';
import { createClock } from './clock.js';

export function createOnlineSession({ transport, host, name, skill, noSkill = false, points = 11, autoBot = null,
  onStatus = () => {}, onStart = () => {}, onEnd = () => {} }) {
  const clock = createClock({ host });
  const now = () => clock.matchTime();
  const send = (m, rel = true) => transport.send(m, rel);
  let phase = 'hello', peer = null, mode = { noSkill, points }, seed = 1, lastRecv = performance.now(), silent = false;
  let helloTimer = 0, pongs = 0, game = null, ended = false;
  const inbox = [], sched = [], snaps = [];
  let lastShot = null, shotId = 0, holdAt = 0, pendingOwn = false, snapT = 0, slowRaw = null, knocked = false;

  transport.onMessage = (m) => {
    lastRecv = performance.now();
    if (silent) { silent = false; onStatus('back'); }
    switch (m.k) {
      case 'hello': return onHello(m);
      case 'welcome': return onWelcome(m);
      case 'reject': return finish(m.why === 'version' ? 'version' : 'full');
      case 'full': return finish('full');
      case 'ping': send(clock.pong(m)); return;
      case 'pong': clock.onPong(m); if (phase === 'sync' && ++pongs === NET.pingSamples) ready(); return;
      case 'ready': if (host && phase !== 'play') { clock.setPeerRtt(m.rtt); start(); } return;
      case 'bye': return finish('left');
      case 's': snaps.push(m); if (snaps.length > 1 && snaps[snaps.length - 2].t > m.t) snaps.sort((x, y) => x.t - y.t); if (snaps.length > 30) snaps.shift(); return;
      default: if (phase === 'play') inbox.push(m);
    }
  };
  transport.onDrop = () => { silent = true; onStatus('reconnecting'); };

  // ---- handshake: hello → welcome (host's mode wins) → 8 pings → ready → play ----
  function hello() { send({ k: 'hello', build: BUILD, name, skill }); }
  if (!host) { hello(); helloTimer = setInterval(hello, 1000); }
  function onHello(m) {
    if (!host) return;
    if (m.build !== BUILD) { send({ k: 'reject', why: 'version' }); return finish('version'); }
    if (phase === 'play') return;                                  // a resent hello after a reconnect
    peer = m; seed = (Math.random() * 0xffff | 0) || 1;
    send({ k: 'welcome', build: BUILD, name, skill, noSkill: mode.noSkill, points: mode.points, seed });
    phase = 'sync';
  }
  function onWelcome(m) {
    if (host || phase !== 'hello') return;
    clearInterval(helloTimer);
    if (m.build !== BUILD) return finish('version');
    peer = m; seed = m.seed; mode = { noSkill: m.noSkill, points: m.points };
    onStatus('mode', mode);
    phase = 'sync';
    for (let i = 0; i < NET.pingSamples; i++) setTimeout(() => send(clock.ping()), i * NET.pingGap);
  }
  function ready() { setTimeout(() => { send({ k: 'ready', rtt: clock.rtt }); start(); }, 600); }   // guest sees the host's mode briefly

  const tick = setInterval(() => {
    if (ended) return;
    const quiet = performance.now() - lastRecv;
    if (phase === 'play' && !host) send(clock.ping());
    if (phase === 'play' && quiet > NET.silentAfter && !silent) { silent = true; onStatus('reconnecting'); }
    if (phase === 'play' && quiet > NET.reconnectWindow) finish('left');
  }, NET.resyncEvery / 5);

  function start() {
    if (phase === 'play') return;
    phase = 'play'; lastRecv = performance.now();
    onStart({ noSkill: mode.noSkill, points: mode.points, seed, firstServer: host ? 0 : 1, oppName: peer.name,
      mySkill: mode.noSkill ? null : skill, net });
  }
  function finish(reason) {
    if (ended) return;
    ended = true; clearInterval(tick); clearInterval(helloTimer);
    if (reason !== 'left' && reason !== 'version' && reason !== 'full') send({ k: 'bye' });
    const score = game ? [...game.rally.state.score.score] : [0, 0];
    setTimeout(() => transport.close(), 200);
    onEnd(reason, { score, over: game ? game.rally.state.score.over : false });
  }

  const lead = () => Math.max(NET.leadMin, clock.rtt);

  // ---- the game adapter (createGame({ net })) ----
  const net = {
    clock, host, get phase() { return phase; }, inbox, sched, get oppName() { return peer && peer.name; },
    get remoteSkill() { return mode.noSkill || !peer ? null : peer.skill || null; },
    rallyOpts: {
      remote: 1,
      // defender-authoritative: a shot flying at the remote player lands here only after RTT + grace without news
      canJudge(st) {
        if (st.lastHitter === 1) return true;
        if (!holdAt) holdAt = now();
        return now() - holdAt >= clock.rtt + NET.judgeGrace;
      },
    },
    onReflex(i, pass) { if (i === 0) send({ k: 'reflex', pass }); },
    onLeave() { finish('quit'); },
    leave() { finish('quit'); },
    beforeStep(g) {
      game = g;
      if (!slowRaw) wrapSlowmo(g.slowmo);
      const out = [], t = now(), r = g.rally;
      const take = (evs) => { for (const e of evs) { e.fromNet = true; out.push(e); } };
      while (inbox.length) {
        const m = inbox.shift();
        if (m.k === 'shot') {
          take(r.applyShot(mirrorShot(m.shot), 1, Math.max(0, (t - m.t0) / 1000), m.serve));
          lastShot = r.state.shot; holdAt = 0;
        } else if (m.k === 'point') {
          take(r.applyPoint(1 - m.side, m.why, m.knocked));
          take(r.setScore([m.score[1], m.score[0]], 1 - m.server));
        } else if (m.k === 'skill') sched.push({ side: 1, at: m.at, ang: m.ang });
        else if (m.k === 'reflex') { if (g.skills) g.skills.reflexResult(1, m.pass); }
        else if (m.k === 'slow') {
          const dur = (m.dur ?? SLOWMO[m.kind].dur) - Math.max(0, (t - m.at) / 1000);
          if (dur > 0.02) slowRaw.request(m.kind, dur);
        } else if (m.k === 'slowEnd') slowRaw.release(m.kind);
      }
      for (let i = sched.length - 1; i >= 0; i--) {
        const s = sched[i];
        if (s.at > t) continue;
        sched.splice(i, 1);
        if (s.side === 0) pendingOwn = false;
        if (g.skills) { g.skills.setChantAngle(s.ang); g.skills.activate(s.side, true); }
      }
      return out;
    },
    nearInput(human, g) {
      let inp = autoBot ? autoBot.think(g.rally) : human;
      if (inp.skill) {
        if (g.skills && !pendingOwn && g.skills.canUse(0)) {
          const at = now() + lead(), ang = Math.floor(Math.random() * 8) * Math.PI / 4;
          send({ k: 'skill', at, ang }); sched.push({ side: 0, at, ang }); pendingOwn = true;
        }
        inp = { ...inp, skill: false };
      }
      return inp;
    },
    afterStep(ev, g, dt) {
      const st = g.rally.state, t = now();
      if (st.shot && st.shot !== lastShot && st.lastHitter === 0) {      // my hit (incl. serves and `Flash` returns)
        lastShot = st.shot; holdAt = 0;
        send({ k: 'shot', id: ++shotId, t0: t - st.t * 1000, serve: st.isServe, shot: packShot(st.shot) });
      }
      for (const e of ev) {
        if (e.fromNet) continue;
        if (e.type === 'knocked' && e.side === 0) knocked = true;
        else if (e.type === 'point') {
          if (knocked || st.lastHitter === 1)                            // I was the defender: my decision
            send({ k: 'point', side: e.side, why: e.why || null, knocked, score: [...st.score.score], server: st.score.server });
          knocked = false;
        }
      }
      // remote avatar: 100 ms behind, interpolated between snapshots
      if (snaps.length) {
        const rt = t - NET.interpDelay;
        let a = snaps[0], b = snaps[0];
        for (let i = 0; i < snaps.length; i++) { if (snaps[i].t <= rt) a = snaps[i]; else { b = snaps[i]; break; } b = snaps[i]; }
        const f = b.t > a.t ? Math.max(0, Math.min(1, (rt - a.t) / (b.t - a.t))) : 1;
        applySnap(st.players[1], a, b, f);
      }
      snapT += dt;
      if (snapT >= 1 / NET.snapHz) { snapT = 0; send(packSnap(st.players[0], t), false); }
    },
  };
  // apex slow-mo from my own `Cầu lửa` / `Ảo ảnh` is mirrored on the other screen at the same matchTime
  function wrapSlowmo(sm) {
    slowRaw = { request: sm.request.bind(sm), release: sm.release.bind(sm) };
    sm.request = (k, d) => { const ok = slowRaw.request(k, d); if (ok && k === 'apexSmash') send({ k: 'slow', kind: k, dur: d, at: now() }); return ok; };
    sm.release = (k) => { if (k === 'apexSmash' && sm.active === k) send({ k: 'slowEnd', kind: k }); slowRaw.release(k); };
  }
  return { net, clock, finish, get phase() { return phase; }, get ended() { return ended; } };
}
