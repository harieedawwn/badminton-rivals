# Online spec

## Decision
WebRTC DataChannel peer-to-peer via **PeerJS** (free public PeerServer for signalling, Google STUN). Zero server to rent or deploy; P2P gives the lowest latency (same Wi-Fi ~5 ms, same city 4G ~20–40 ms).
Fallback when ICE fails (some carrier NATs): optional relay `worker/relay.js` — a Cloudflare Worker + Durable Object WebSocket room (free plan). Enabled only if `RELAY_URL` is set in `src/net/config.js`; the user deploys it once with `npx wrangler deploy`. Why not Firebase RTDB: 100–300 ms round trips. Why not relay-first: extra hop and a deploy step for everyone.

Badminton tolerates latency because the shuttle is event-driven and deterministic: a ~1 s flight absorbs 50 ms of delay, so we never need rollback.

## Rooms
- `Tạo phòng`: host gets a 5-character code (A–Z without I/O, digits 2–9), peer id = `br-<code>`. Shows the code large with a copy button.
- `Vào phòng`: code input (auto-uppercase), `Vào`. Errors in plain Vietnamese ("Không tìm thấy phòng", "Phòng đã đủ người").
- `Ghép trận`: visible, dimmed, shared SVG lock, not clickable.
- Mode chosen before: `Đấu thường` or red `Không sử dụng skill`; the host's choice wins and is shown to the guest.

## Netcode
- Host is time master. Clock sync: 8 ping samples at join, offset = median, re-sampled every 5 s; `matchTime()` on both sides.
- Each player is authoritative for its own avatar (no input lag): state snapshots 20 Hz (pos, vel, jump, anim, stamina, face, skill state). Remote avatar rendered 100 ms behind with interpolation.
- Hitter-authoritative shots: on hit, send `ShotEvent {id, t0 (matchTime), p0, v0, drag, gravity, gravityAfterApexMul, flags, type, visualAnimation, by}`. Receivers build the identical trajectory (fixed-step integrator, plain arithmetic) and sample at `matchTime − t0`; first frame blends over 80 ms.
- Defender-authoritative outcome: only the side the shuttle is flying toward decides whether it was returned. If it hits, it sends the next ShotEvent; if the trajectory lands, it sends `PointEvent`. The attacker waits for either until `tLand + RTT + 150 ms`, then accepts the landing. No double decisions.
- Game time = ∫ timeScale; timeScale is a function of matchTime from scheduled events → slow-mo is identical on both screens.
- Slow-mo / skill events are scheduled at `matchTime + lead`, lead = max(120 ms, RTT). The activator also waits for the lead (feels like a short wind-up animation, which covers it).
- `Đầu xạ Chú pháp`: event carries seed + start time. Each player judges ONLY their own stick input against the window on their own device and sends `ReflexResult`. A missing result by window end + 1 s counts as success. ⇒ ping can never cause an unfair freeze.
- Reliable ordered channel for events; unreliable unordered channel for snapshots.
- No pause online. Disconnect: 8 s reconnect window, then "Đối thủ đã thoát" and return to menu with Xu for points won.
- Version handshake: mismatched build hash → "Hai máy đang dùng bản khác nhau, hãy tải lại trang".
- Anti-cheat: none beyond sanity (shot speed caps, position bounds); it's a friends game.
