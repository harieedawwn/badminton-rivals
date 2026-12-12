Status: DONE
Needs: —
Touches: src/render/characters/**, src/render/matcap.js, src/render/toon.js, src/render/props.js
Model: Opus 5.5 · high — highest-taste piece; owner explicitly spends budget here
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/DESIGN.md (Characters, Look), docs/spec/upgrade2.md §1, reference/char_0*.jpg (one contact sheet), reference/blueprint_01_character_ruler.jpg; skills: art-direction
## Do
Rebuild all 6 looks from scratch (keep the public API of `createCharacter`, `setFace`, `setTint`, `setRacketScale`, `setFlatten`, and the viewer `?viewer=1`). Follow upgrade2.md §1 exactly: real garment geometry (two-leg shorts, pleated skirts, collars, sleeves, layered hair), solid per-garment colours (no vertex-colour stripes), one SkinnedMesh per character with smooth weights, Toon material (soft 3-step ramp, no outlines/halftone).
Work in rounds: build → viewer contact sheet next to the reference crop → fix. Max 3 rounds.
## Done when
- [x] contact sheet: 6 looks front+back beside `reference/char_0*.jpg`; shorts show 2 legs, skirts pleated, collars/sleeves clean, no jagged colour edges
- [x] elbow/knee/shoulder/hip bend at 90° shows no gaps or candy-wrapper twist (1 sheet, look 1)
- [x] ≤ 4 draw calls per character; median frame ≤ 16.7 ms at 6× throttle in a rally
- [x] `npm test` + `npm run e2e` green
## Log
- 2026-12-12 P09 done. Rebuilt characters: `body.js` (rig/bones, weight field per zone, parametric torso + overlay panels: raglan, sash band, polo collar stand + 2 flaps, tank + side panels, yoke; sleeves with hem trim; two-leg shorts = per-leg tube morphing from a half-pelvis "D" to a flared circle, crotch split, hem lip, analytic normals on the pelvis part; 14-knife-pleat lined skirt; socks, shoes), `hair.js` (scalp cap with per-style hairline + tuck row, swept locks, shaped fringe shell with pointed-lock edge for every style, bob shell, curls, bun, backwards cap, headband, glasses), `kit.js` (grid/axisTube/lock/profile/Pieces), `toon.js` (MeshToonMaterial 3-step ramp + fresnel rim + tint uniform). `matcap.js` deleted; props use the Toon material.
- Per character: SkinnedMesh body (20 bones incl. elbows/knees/feet/racket) + rigid head mesh on the head bone + face shell + racket = 4 draw calls, 5.36k–5.98k tris. `animate.js` now drives elbows/knees/feet and grounds hips via the 2-bone leg chain (P13 owns the feel).
- Gotcha: the hemisphere + key light live in Toon uniforms (src/render/toon.js TOON), not scene lights — stage.js is outside Touches and already had 3 lights that nothing used; this keeps viewer/locker/game identical and the arena unaffected.
- Gotcha: garment pieces share one weight field per zone (torso/arm/leg/skirt), so layers never separate; shoulder/hip domes are centred on the pivots so 90°+ bends leave no gaps (viewer `?viewer=1&look=0&side=1&pose=bend`).
- Viewer: `&side=1` (one look, front + back close), `&pose=bend` (90° joint test).
- Owner feedback mid-phase: "everyone looks bald, no fringe" → added `fringe()` shells (forehead to eyebrows, pointed lock tips, puffed rows) to all looks; curly gets a front curl row.
- Checks: npm test 102/102; e2e 19/19; PERF6x rafMed 16.7 ms, workMed 2.9 ms, 18 calls, 17k tris (rally, 390×844, swiftshader).
