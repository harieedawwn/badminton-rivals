# Decisions & findings (read before changing camera, look or netcode)

- 2026-12 Camera: blueprint numbers (pos (0, 11.5, 12), −55°, FOV 42–45°) do not reproduce the mockup. Fitting the mockup's court lines gives a ~20° pitch with a horizontal FOV ≈ 38–44°. Chosen: hFOV 44° (blueprint's FOV read as horizontal, kept constant across aspects), camera (0, 9.35, 14.35), pitch 32° — mockup framing for the near half, steeper so the far half stays readable on a phone (far half ≈ 10% of screen height instead of 3%).
- The arena PNG cannot be used as a pre-rendered backdrop: its perspective is not physically consistent (far half compressed ~9:1 vs near half), so 3D characters would never sit on its lines. The arena is modelled (low poly, baked colours) instead.
- Shuttle at real size is ~3 px at this camera → drawn at 2.4× with a ground dot; physics uses real values (drag k = 0.2 ⇒ terminal ≈ 7 m/s like a feather shuttle).
- Online: PeerJS P2P + optional Cloudflare DO relay (online.md).
- SFX are synthesised (tools/sfx_badminton.py): modal impacts, stick-slip squeaks, glass partials, Poisson crackles; round 1 A/B audition, round 2 user feedback locked one dry, short, synth-free style with a baked mix hierarchy (DESIGN.md → Sound).
- Pre-written core: `src/config.js`, `src/physics/shuttle.js`, `src/render/stage.js` — keep their APIs; extend, don't rewrite.
