// Room flow glue between the online screen, the transports and the session. main.js supplies onStart/onEnd.
import { makeCode } from './protocol.js';
import { hostRoom, joinRoom, bridge, withLag } from './transport.js';
import { createOnlineSession } from './session.js';

export function createLobby({ getMode = () => 'p2p', getMe, onStart, onEnd, lag = 0, autoBot = null }) {
  let cur = null;
  const status = { fn: () => {} };
  function cancel() { if (cur) { const c = cur; cur = null; if (c.session) c.session.finish('quit'); else c.transport.close(); } }
  function begin(transport, host, opts) {
    const me = getMe();
    const session = createOnlineSession({ transport: withLag(transport, lag), host, name: me.name, skill: me.skill, noSkill: !!opts.noSkill,
      points: opts.points, autoBot,
      onStatus: (k, d) => status.fn(k, d),
      onStart: (cfg) => onStart(cfg, session),
      onEnd: (why, info) => { if (cur && cur.session === session) cur = null; onEnd(why, info); } });
    cur = { transport, session };
    return session;
  }
  return {
    cancel, setStatus(fn) { status.fn = fn || (() => {}); },
    get session() { return cur && cur.session; },
    async host(opts) {
      cancel();
      for (let i = 0; i < 4; i++) {
        const code = makeCode(), t = hostRoom(code, getMode());
        cur = { transport: t };
        try { await t.ready; } catch (e) { t.close(); if (e.code === 'taken') continue; status.fn('net'); return null; }
        if (!cur || cur.transport !== t) { t.close(); return null; }      // cancelled meanwhile
        begin(t, true, opts);
        status.fn('code', code);
        return code;
      }
      status.fn('net'); return null;
    },
    async join(code) {
      cancel();
      status.fn('connecting');
      const pending = { transport: { close() {} } };
      cur = pending;
      let t;
      try { t = await joinRoom(code, getMode()); } catch (e) { if (cur === pending) cur = null; status.fn(e.code === 'notFound' ? 'notFound' : e.code === 'full' ? 'full' : 'net'); return false; }
      if (cur !== pending) { t.close(); return false; }
      begin(t, false, {});
      return true;
    },
    // tests: loopback transport between two browser contexts
    bridge(host, opts) { cancel(); const t = bridge(); return begin(t, host, opts); },
  };
}
