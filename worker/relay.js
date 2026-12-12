// Optional fallback relay for `Đấu Online` when WebRTC (ICE) fails: a Cloudflare Worker + one Durable Object per room.
// wss://<worker>/?room=ABCDE&role=host|guest. The DO pairs one host with one guest and forwards text frames.
// Control frames to clients: {"k":"_peer","on":true|false}. Close codes: 4004 room not found, 4009 room full.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const room = (url.searchParams.get('room') || '').toUpperCase();
    if (req.headers.get('Upgrade') !== 'websocket' || !/^[A-Z2-9]{5}$/.test(room)) return new Response('Badminton: Rivals relay', { status: 200 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
  },
};

export class Room {
  constructor(state) { this.state = state; this.host = null; this.guest = null; }
  async fetch(req) {
    const role = new URL(req.url).searchParams.get('role') === 'host' ? 'host' : 'guest';
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    const other = () => (role === 'host' ? this.guest : this.host);
    if (role === 'guest' && !this.host) { server.close(4004, 'not found'); return new Response(null, { status: 101, webSocket: client }); }
    if (this[role] && this[role].readyState === 1 && role === 'guest') { server.close(4009, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    if (this[role]) try { this[role].close(1000, 'replaced'); } catch { /* gone */ }
    this[role] = server;
    server.send('{"k":"_ready"}');
    const o = other();
    if (o) { o.send('{"k":"_peer","on":true}'); server.send('{"k":"_peer","on":true}'); }
    server.addEventListener('message', (e) => { const t = other(); if (t) try { t.send(e.data); } catch { /* peer gone */ } });
    server.addEventListener('close', () => {
      if (this[role] !== server) return;
      this[role] = null;
      const t = other(); if (t) try { t.send('{"k":"_peer","on":false}'); } catch { /* gone */ }
    });
    return new Response(null, { status: 101, webSocket: client });
  }
}
