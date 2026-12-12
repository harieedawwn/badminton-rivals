// Transports. All expose { ready: Promise, send(msg, reliable = true), onMessage: fn, close() }.
// - PeerJS (default): WebRTC DataChannels, 'r' reliable+ordered for events, 'u' unreliable for snapshots.
//   Host peer id = br-<code>. A guest that drops reconnects on its own; the host takes the new connection.
// - relay: WebSocket room on worker/relay.js (only if RELAY_URL is set; used when ICE fails).
// - bridge: test-only loopback through window.__netOut / window.__netIn (Playwright forwards between contexts).
// withLag() delays every send by a fixed one-way latency (?lag=ms, tests).
import { NET, RELAY_URL } from './config.js';

function base() {
  const t = { onMessage: null, onDrop: null, closed: false };
  t.recv = (d) => { if (t.closed || !t.onMessage) return; let m = d; if (typeof d === 'string') { try { m = JSON.parse(d); } catch { return; } } t.onMessage(m); };
  return t;
}
const err = (code) => Object.assign(new Error(code), { code });

// ---- PeerJS ----
async function loadPeer() { const m = await import('peerjs'); return m.Peer || m.default; }
const peerOpts = () => ({ debug: 0, config: { iceServers: NET.ice } });

export function hostPeer(code) {
  const t = base();
  let peer = null, r = null, u = null;
  t.ready = loadPeer().then((Peer) => new Promise((res, rej) => {
    peer = new Peer(NET.peerPrefix + code, peerOpts());
    peer.on('open', () => res(t));
    peer.on('error', (e) => { if (e.type === 'unavailable-id') rej(err('taken')); else if (!r) rej(err('net')); });
    peer.on('disconnected', () => { if (!t.closed) try { peer.reconnect(); } catch { /* signalling lost; data channels keep working */ } });
    peer.on('connection', (c) => {
      if (c.label === 'u') { if (!r || r.peer === c.peer) { u = c; c.on('data', t.recv); } else c.close(); return; }
      if (r && r.open && r.peer !== c.peer) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 300); }); return; }
      if (r && r !== c) try { r.close(); } catch { /* replaced by the reconnecting guest */ }
      r = c; c.on('data', t.recv);
      c.on('close', () => { if (r === c && t.onDrop) t.onDrop(); });
    });
  }));
  t.send = (m, rel = true) => { const c = rel ? r : (u && u.open ? u : r); if (c && c.open) c.send(m); };
  t.close = () => { t.closed = true; try { peer && peer.destroy(); } catch { /* already gone */ } };
  return t;
}

export function joinPeer(code) {
  const t = base();
  let peer = null, r = null, u = null, timer = 0, opened = false;
  const target = NET.peerPrefix + code;
  function dial() {
    if (t.closed || !peer || peer.destroyed) return;
    r = peer.connect(target, { label: 'r', reliable: true, serialization: 'json' });
    u = peer.connect(target, { label: 'u', reliable: false, serialization: 'json' });
    r.on('data', t.recv); u.on('data', t.recv);
    r.on('open', () => { opened = true; t._res && t._res(t); });
    r.on('close', () => { if (t.closed) return; if (t.onDrop) t.onDrop(); clearTimeout(timer); timer = setTimeout(dial, NET.retryEvery); });
  }
  t.ready = loadPeer().then((Peer) => new Promise((res, rej) => {
    t._res = res;
    peer = new Peer(undefined, peerOpts());
    peer.on('open', dial);
    peer.on('error', (e) => {
      if (opened) { clearTimeout(timer); timer = setTimeout(dial, NET.retryEvery); return; }   // reconnect attempts
      rej(err(e.type === 'peer-unavailable' ? 'notFound' : 'net'));
    });
    setTimeout(() => { if (!opened) rej(err('timeout')); }, NET.connectTimeout);
  }));
  t.send = (m, rel = true) => { const c = rel ? r : (u && u.open ? u : r); if (c && c.open) c.send(m); };
  t.close = () => { t.closed = true; clearTimeout(timer); try { peer && peer.destroy(); } catch { /* already gone */ } };
  return t;
}

// ---- relay (Cloudflare Worker + Durable Object room) ----
export function relay(code, role) {
  const t = base();
  let ws = null, timer = 0;
  t.ready = new Promise((res, rej) => {
    const open = () => {
      ws = new WebSocket(`${RELAY_URL}?room=${code}&role=${role}`);
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.k === '_peer') { if (m.on) res(t); else if (t.onDrop) t.onDrop(); return; } t.recv(m); };
      ws.onclose = (e) => {
        if (t.closed) return;
        if (e.code === 4004) rej(err('notFound')); else if (e.code === 4009) rej(err('full'));
        else { if (t.onDrop) t.onDrop(); timer = setTimeout(open, NET.retryEvery); }
      };
    };
    open();
  });
  t.send = (m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  t.close = () => { t.closed = true; clearTimeout(timer); try { ws && ws.close(); } catch { /* gone */ } };
  return t;
}

// ---- test loopback ----
export function bridge() {
  const t = base();
  window.__netIn = (s) => t.recv(s);
  t.ready = Promise.resolve(t);
  t.send = (m) => { if (!t.closed && window.__netOut) window.__netOut(JSON.stringify(m)); };
  t.close = () => { t.closed = true; };
  return t;
}

export function withLag(t, ms) {
  if (!ms) return t;
  const send = t.send;
  t.send = (m, rel) => { const s = JSON.parse(JSON.stringify(m)); setTimeout(() => send(s, rel), ms); };
  return t;
}

// Host: listen on PeerJS (+ relay when configured); the first channel a guest speaks on wins.
export function hostRoom(code) {
  const p = hostPeer(code);
  if (!RELAY_URL) return p;
  const rl = relay(code, 'host'), t = base();
  let cur = null;
  for (const s of [p, rl]) s.onMessage = (m) => { if (!cur) cur = s; if (s === cur) t.recv(m); };
  for (const s of [p, rl]) s.onDrop = () => { if (s === cur && t.onDrop) t.onDrop(); };
  rl.ready.catch(() => {});
  t.ready = p.ready.then(() => t);
  t.send = (m, rel) => (cur || p).send(m, rel);
  t.close = () => { t.closed = true; p.close(); rl.close(); };
  return t;
}
// Guest: PeerJS first; on a timeout/ICE failure fall back to the relay when configured.
export async function joinRoom(code) {
  const p = joinPeer(code);
  try { return await p.ready; } catch (e) {
    p.close();
    if (!RELAY_URL || e.code === 'notFound') throw e;
    return relay(code, 'guest').ready;
  }
}
