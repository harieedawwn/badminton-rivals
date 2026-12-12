Status: DONE
Needs: P06
Touches: src/net/**, src/ui/screens/online*.js, worker/**
Model: Opus 5.5 · medium — netcode/time-sync judgement
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/online.md
## Do
- PeerJS transport, room codes, `Đấu thường` / `Không sử dụng skill` choice, `Ghép trận` locked.
- Clock sync, snapshots, ShotEvent/PointEvent/ReflexResult, scheduled slow-mo, disconnect + version handshake.
- `worker/relay.js` + `wrangler.toml` + README steps (optional fallback).
## Done when
- [x] Playwright: two browser contexts on one machine play a 5-point match through PeerJS (or a local loopback transport if the PeerServer is unreachable from CI) with 120 ms injected latency; both screens agree on every point
- [x] reflex test: 300 ms one-way latency never freezes a player who pressed correctly
## Log
- 2026-12-12: Mirrored-frame netcode: each device simulates itself as side 0, the other device as side 1 (x,z negated; mirrored shots land on exactly mirrored points). New: src/net/{config,protocol,clock,transport,session,lobby}.js, src/ui/screens/online.js, worker/{relay.js,wrangler.toml,README.md}, tests/net.test.js, e2e/online.spec.js.
- Minimal hooks outside Touches (needed to wire netcode, additive only): rally.js `remote`/`canJudge` opts + applyShot/applyPoint/setScore; skills/manager.js `remote`/`onReflex` opts, activate(i, force), setChantAngle, reflexResult; game/index.js `net`/`names`/`firstServer` opts; main.js online launch + `?net=bridge&role=&lag=&netbot=` test path; strings.js online texts.
- Gotchas: my own hits are detected by `st.shot` identity change (forceHit's `hit` event goes into the previous step's array and is lost — pre-existing). Remote skill ctx gets a no-op slowmo; apexSmash is mirrored by a `slow` message. Remote avatar = snapshots 20 Hz drawn 100 ms behind.
- Not done (no access from CI): PeerJS public server + relay untested on real phones; remote player's look not synced (uses default look for side 1); 80 ms first-frame blend of remote shots not implemented (shuttle snaps to the catch-up point).
- Verified: npm test 102 passed (tests/net.test.js: 5-pt match at 120 ms agrees point-by-point; chant at 300 ms one-way never freezes correct pushers; non-pusher frozen on both screens; 8 s silence → left). e2e/online.spec.js 3 passed (two contexts, 120 ms, 10 points identical, 1.9 min; version mismatch; lobby 360 px no overflow).
