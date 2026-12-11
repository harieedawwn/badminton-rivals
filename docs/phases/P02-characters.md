Status: CLAIMED 23:22Z 2026-12-11
Needs: P01
Touches: src/render/characters/**, src/render/props.js, src/render/matcap.js
Model: Sonnet 5.5 · medium — precise part-by-part spec; taste checked by the manager afterwards
Chain: no
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/DESIGN.md (Characters, Look), reference/char_0*.jpg, reference/blueprint_01_character_ruler.jpg, reference/ref_racket_and_shuttlecock_3d.jpg; skills: art-direction
## Do
- `createCharacter(lookIndex)` → {root, joints, setFace(name), setTint(white for Robot), setRacketScale(s), setFlatten(on)}; 6 looks from the DESIGN.md table, identical skeleton, no names.
- Matcap material system (perf.md §2), vertex-coloured merged parts, ≤ 8 meshes per character.
- Face decal shell with the 4 PNGs (DESIGN.md mapping), texture swap without re-creating materials.
- Procedural animation library `animate(char, state, t)`: idle ready stance, walk, run, brake lean, jump/hold/land, swing poses for drop / clear / drive / smash / serve driven by a 0–1 phase (visualAnimation is separate from physics).
- Racket + shuttle models (shuttle 2.4× visual scale, ground dot), blob shadow.
- Debug page `?viewer=1`: 6 characters in a row, front and back, turntable.
## Done when
- [ ] one contact sheet: viewer front row + back row vs `reference/char_0*.jpg` (proportions on the ruler marks within ±3 cm)
- [ ] all 4 faces visible on look 1 in a 2×2 crop
- [ ] ≤ 8 draw calls per character
## Log
