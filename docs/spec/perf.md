# Performance architecture (low-end phones are the target)

Reference low-end device: ~2020 budget Android (Mali-G52 / Adreno 610 class, 3 GB RAM, 720×1600). Must hold 60 fps there at "M" or 30 fps at "L" with no thermal throttling in a 10-minute match. Test proxy: Chrome DevTools CPU 6× slowdown + 720×1600 viewport.

## The big wins (why it looks rich but runs light)
1. **Fixed camera ⇒ baked world.** The arena never moves relative to the camera, so all its lighting (sun patches, AO under stands, soft gradients) is baked into vertex colours / one 1024² lightmap at build time and drawn with `MeshBasicMaterial`: no lights, no shadows, 1–3 draw calls total for the static world (merge with `BufferGeometryUtils.mergeGeometries`, group by material).
2. **(Superseded by upgrade2 §1: Toon material + 1 hemisphere + 1 directional light on a layer only characters/props use; skinned, ≤ 4 draw calls per character.)** Old: Matcap shading for characters. One soft studio matcap (generated into a 256² canvas at boot) + per-part colour via vertex colours ⇒ the Switch-Sports look with zero light calculations. Each character = ≤ 8 merged meshes (head+hair+face shell, torso, 2 arms, 2 legs, racket, accessory) ⇒ ≤ 16 draw calls for both players.
3. **No skinning.** Rigid joint hierarchy with procedural animation (pose curves in code); no skeleton upload, no morph targets.
4. **No post-processing.** No bloom/SSAO/FXAA. Glow = additive sprites; "fire" = additive particle quads; glass = one box with a cheap fresnel ShaderMaterial.
5. **Blob shadows** (one shared radial texture, instanced quads) instead of shadow maps.
6. **Court lines** in one mipmapped canvas texture on the mat (anisotropy 4 on M/H).

## Budgets (enforced by `npm run e2e` perf check where possible)
| Item | Budget |
|---|---|
| Draw calls in a rally | ≤ 40 (L), ≤ 60 (H) |
| Triangles on screen | ≤ 120k |
| Textures GPU memory | ≤ 24 MB |
| JS heap growth over 3 min rally | < 5 MB (no per-frame allocations: reuse vectors, pools) |
| Initial download (menu usable) | ≤ 400 KB gzip; game chunk lazy, total ≤ 2 MB incl. audio |
| Frame time median (6× CPU throttle) | ≤ 16.7 ms on M |

## Quality governor (src/render/quality.js)
Tiers: L = render scale 0.75 × min(DPR,1.5), antialias off, particles × 0.5, 30 fps cap if still slow; M = min(DPR,1.5), antialias on; H = min(DPR,2), antialias on, full particles. Start tier from a quick GPU string + `hardwareConcurrency`/`deviceMemory` guess; then measure the median frame time every 2 s with hysteresis: > 20 ms for 4 s ⇒ step down (render scale first, then tier), < 12 ms for 10 s ⇒ step up once. Changing antialias needs a renderer re-create — only allowed between rallies. Settings toggle `Tiết kiệm pin` forces 30 fps + L.

## Loop
- requestAnimationFrame; fixed 60 Hz game logic with accumulator; shuttle sampled from the precomputed trajectory (no per-frame physics).
- Pause rendering when the tab is hidden or the pause menu is open (render one frame, then stop).
- DOM UI is separate from the canvas; HUD updates only when values change (no per-frame layout).
- Touch: pointer events with `touch-action: none` on the control layer; passive listeners elsewhere.

## Audio cost
Pre-decoded mono AudioBuffers with baked short room tail; no ConvolverNode at runtime; max 12 voices, oldest-steal; StereoPannerNode by x; distance = gain + one shared lowpass per far-side voice.
