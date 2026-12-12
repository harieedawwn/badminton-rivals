// Online tunables (docs/spec/online.md). RELAY_URL = deployed worker/relay.js (wss://…), '' = PeerJS only.
export const RELAY_URL = '';
export const NET = {
  peerPrefix: 'br-',
  codeChars: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',   // A–Z without I/O, digits 2–9
  codeLen: 5,
  pingSamples: 8, pingGap: 40, resyncEvery: 5000,   // ms
  snapHz: 20, interpDelay: 100,                      // remote avatar drawn 100 ms behind
  leadMin: 120,                                      // skill events at matchTime + max(leadMin, RTT)
  judgeGrace: 150,                                   // attacker accepts the landing after RTT + this
  reflexGrace: 1000,                                 // missing ReflexResult → success (in manager: 1 s)
  silentAfter: 1500, reconnectWindow: 8000,          // ms
  connectTimeout: 9000, retryEvery: 1500,
  ice: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }],
};
export const netModes = (relayUrl = RELAY_URL) => ({ p2p: true, relay: !!relayUrl });
