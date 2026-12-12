# Badminton: Rivals — locked art & sound direction

## Look
- Smooth stylised 3D like Nintendo Switch Sports: soft studio shading, saturated but gentle colours, no outlines, no comic ink, no Pixar-realistic faces.
- Targets: `reference/gameplay_master_mockup_3d.jpg` (composition), `reference/arena_indoor_3d_empty.jpg` (arena), `reference/char_0*.jpg` (6 looks), `reference/ref_racket_and_shuttlecock_3d.jpg`, `reference/vfx_frozen_2d_glass_pane.jpg`.
- Arena palette (sampled from the arena render): court mat #2f9e78 with lighter outer border #3fb08a, lines #f4f7f2, wood floor #e9c497 → sun patches #f6dcb4, stands seats #7fcfc6 / #5ab3c2, structure cream #eef0ea, accent blue #4a86c9, ceiling white #f4f6f8 with skylight panels #dff1ff, banners teal/orange/purple.
- Shading (upgrade 2): characters use bright soft Toon shading (3-step ramp + light rim), no outlines/halftone/comic effects. The arena stays baked/unlit. See spec/upgrade2.md §1.
- Blob shadows (soft radial), never shadow maps.

## Characters (identical stats; looks only; no preset names)
Proportions from `reference/blueprint_01_character_ruler.jpg`, height H = 1.15 m, 3.0 heads (1 head = 0.383 m):
| Mark | Height |
|---|---|
| top of hair | 1.15 |
| eye line (face decal centre) | 0.90 |
| chin / neck | 0.747 (head sphere r ≈ 0.20, centre ≈ 0.95) |
| shoulders (width 0.36) | 0.678 |
| shirt hem | 0.46 |
| knee | 0.276 |
| ankle / sock top | 0.10 |

Built per spec/upgrade2.md §1: skinned body, real garment geometry (two-leg shorts, pleated skirts, collars, sleeves), layered hair locks. Skin #f6d2b8 (look 5: #9a6545).
| # | Hair | Top | Bottom | Shoes | Extras |
|---|---|---|---|---|---|
| 1 | spiky black-navy #1f2633 | raglan: white body, navy sleeves #1f2b4a, orange diagonal band #f27a2a | navy shorts #24304f | white/gum | orange headband, orange wristbands |
| 2 | brown #8a5232 high ponytail, side bangs, yellow tie | mint polo #8ad9c0 white collar | white pleated skirt | white/mint | — |
| 3 | neat short brown #6a4a32 | sky polo #5fb3e6 white collar | charcoal shorts #3b3f44 | white/blue | round brown glasses |
| 4 | black bob #1f1f24 | white tank, red side panels #d93a35 | black shorts | red/white | red cap worn backwards, red wristbands |
| 5 | black curly (cluster of small spheres) #1b1715 | yellow #f2b632 raglan, black sleeves | black shorts | black/yellow | darker skin |
| 6 | navy-purple #2e2b55 low bun, pink hair clip | lavender #c7b3ea, white yoke | light grey pleated skirt #d9dbe0 | white/lilac | — |

Faces: `public/faces/face_{normal,focused,happy,tense}.png` mapped on a partial sphere shell (r × 1.004) on the head front: phi span ≈ 110°, theta span ≈ 100° starting ≈ 58° from the top, so the eye row (~46% down the PNG) sits on the 0.90 m eye line. MeshBasicMaterial, transparent, depthWrite false, polygonOffset. Swap textures by state: normal (default and while frozen), focused (jump smash / attack skill), happy (point won / match won), tense (stamina < 25% or diving save).

Racket: teal frame #2bb3c9 with orange accents, white grip; shuttle: white feather skirt + red band + white cork. Shuttle drawn at 2.4× real size for readability (config.SHUTTLE.visualScale) with a ground dot.

## Camera
Matched to the mockup (see notes.md): horizontal FOV 44° fixed for every aspect, camera (0, 9.35, 14.35), pitch 32° down. Near baseline ≈ 74% down the screen, controls below it.

## UI
- Controls (upgrade 2): move stick bottom-left, elastic slingshot swing stick bottom-right at the same height, `Nhảy` + skill stacked above the right stick toward the edge; player can rearrange everything (`Tùy chỉnh nút`). Mirrored aim: drag right = shot goes left.
- Lock icon: one SVG component (`src/ui/icons.js#lock`) shared by locked skills, looks and `Ghép trận`.
- Settings = plain gear icon.
- Font: Be Vietnam Pro (600/700 titles, 400 body), via fontsource npm.
- Callouts (`Đập`, `Phông cầu`…): short, centred above the court, scale-in 120 ms, fade 500 ms; never cover the near half.

## Sound (no music)
Generator: `tools/sfx_badminton.py` → `public/sfx/*.mp3` + `index.json` (committed). Round 1 auditioned A (hall) vs B (close mic); round 2 user feedback, now LOCKED:
- One style: dry, tight, short. Small room RT60 ≈ 0.45 s at low wet, files trimmed at −48 dB.
- Racket hit = crisp, dry string-bed "pock" (high-passed at 450 Hz, no drum/folk-percussion body, no booming floor).
- No synth tones anywhere, skills included: only filtered noise and physically modelled impacts (Foley / film style).
- `knocked` = heavy, weighty impact + racket ripped away + dull clatter on the mat (not glassy/bottle-like).
- Squeaks soft, lower (≈ 0.8–1.25 kHz), muffled, quiet. `jump` natural and very quiet.
- Mix hierarchy is baked into the files (engine plays them at gain 1): see the mix column in the tool. Hits lead (0 / −4 / −10 dB), net/floor/air −11…−19, skills −2 (shot skills) to −15, crowd −14/−20, feet & steps −24…−30, ui −20.
If the user wants a sound changed, edit the generator and regenerate; never add sample packs without asking.
