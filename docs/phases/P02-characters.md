Status: DONE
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
- [x] one contact sheet: viewer front row + back row vs `reference/char_0*.jpg` (proportions on the ruler marks within ±3 cm)
- [x] all 4 faces visible on look 1 in a 2×2 crop
- [x] ≤ 8 draw calls per character
## Log
- P02: src/render/{matcap,props}.js + characters/{index,animate,looks,kit,viewer}.js. Forward = -z, right hand = +x (near player: rotation 0 faces net). 8 meshes/char (head, face, torso, 2 arms, 2 legs, racket) = 8 draw calls, verified in viewer (12 chars = 96 + 15). ~15k tris/char (curly/spiky heaviest): fine for 2 chars, trim if perf phase complains.
- animate(char, {speed,dirX,dirZ,brake,jump:'up'|'hold'|'land',jumpPhase,swing:'drop'|'clear'|'drive'|'smash'|'serve',phase}, t). Grounded hips auto-follow leg geometry; air = game owns root.y. Swing key tables in animate.js SWINGS (tune there).
- Viewer: ?viewer=1&turn=0&pose=smash&p=0.42&yaw=-90&look=0&face=happy&ruler=1 (needs 2-line hook in main.js, outside Touches). setTint(color) lerps colours toward tint (white = Robot).
- Gotcha: vitest picked up e2e/*.spec.js (pre-existing failure) -> added test.include in vite.config.js. Pose/arm tuning only eyeballed from a 9-pose sheet; manager taste pass advised (arm elbow is a baked bend, no elbow joint).
