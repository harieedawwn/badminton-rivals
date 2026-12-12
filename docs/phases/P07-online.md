Status: CLAIMED 2026-12-12 01:45 UTC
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
- [ ] Playwright: two browser contexts on one machine play a 5-point match through PeerJS (or a local loopback transport if the PeerServer is unreachable from CI) with 120 ms injected latency; both screens agree on every point
- [ ] reflex test: 300 ms one-way latency never freezes a player who pressed correctly
## Log
