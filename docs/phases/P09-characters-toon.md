Status: CLAIMED 2026-12-12 05:19 UTC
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
- [ ] contact sheet: 6 looks front+back beside `reference/char_0*.jpg`; shorts show 2 legs, skirts pleated, collars/sleeves clean, no jagged colour edges
- [ ] elbow/knee/shoulder/hip bend at 90° shows no gaps or candy-wrapper twist (1 sheet, look 1)
- [ ] ≤ 4 draw calls per character; median frame ≤ 16.7 ms at 6× throttle in a rally
- [ ] `npm test` + `npm run e2e` green
## Log
