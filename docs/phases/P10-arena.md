Status: DONE
Needs: —
Touches: src/render/arena.js, src/render/arena/**
Model: Sonnet 5.5 · medium — precise list, baked static world
Chain: no
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §3, reference/arena_indoor_3d_empty.jpg, docs/spec/perf.md
## Do
Densify the arena per upgrade2.md §3, still baked (no lights) and merged.
## Done when
- [x] contact sheet 390×844: before vs after vs reference
- [x] static world ≤ 4 draw calls, ≤ 60k triangles
## Log
- Arena densified in src/render/arena.js (still 1 merged world mesh): ~500 faceless seated spectators (capsule+head, 8 shirt colours, 70% occupancy), trusses + light rigs, pennants/banners (far trusses only; near ones filled the top of the portrait view), far-wall scoreboard, soft ad boards, side-court mat strips, bench chairs/coolers/towels, line-judge chairs, baked floor sheen. Perf: 4 draw calls, ~43k tris (was 1.8k).
- Gotcha: screenshots need #ui hidden (name-entry overlay washes out the canvas); shot script used CHROME_PATH with --no-sandbox.
