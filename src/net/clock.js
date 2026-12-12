// Host = time master. The guest pings, keeps the last N samples, offset/RTT = medians. matchTime() is the same clock
// (ms) on both devices.
import { NET } from './config.js';

const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };

export function createClock({ host, now = () => performance.now() }) {
  const offs = [], rtts = [];
  let offset = 0, rtt = 0, peerRtt = 0;
  return {
    host,
    matchTime: () => now() + offset,
    get rtt() { return host ? peerRtt : rtt; },
    get offset() { return offset; },
    get samples() { return rtts.length; },
    ping: () => ({ k: 'ping', a: now(), rtt }),
    // host side: answer a ping and learn the guest's RTT estimate
    pong(msg) { if (msg.rtt) peerRtt = msg.rtt; return { k: 'pong', a: msg.a, b: now() }; },
    // guest side
    onPong(msg) {
      const c = now(), r = c - msg.a;
      offs.push(msg.b - (msg.a + c) / 2); rtts.push(r);
      if (offs.length > NET.pingSamples) { offs.shift(); rtts.shift(); }
      offset = median(offs); rtt = median(rtts);
    },
    setPeerRtt(r) { peerRtt = r; },
  };
}
