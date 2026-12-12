# Upgrade 2 spec (owner feedback after P01–P08). Overrides older specs where they differ.

## 1. Characters + Toon look (P09)
Problems to remove: vertex-colour stripes with jagged edges, shorts that read as a diaper, glued-on hair, plastic matcap sheen, puppet joints.
Technique (chosen: code-built in three.js, no binary pipeline, stays light and AI-editable):
- **Body**: one `SkinnedMesh` per character (body + clothes merged into one geometry with material groups ≤ 4: skin, garments, hair, shoes/accessories), skeleton: hips, spine, chest, neck, head, shoulder.L/R, upperArm, foreArm, hand, thigh, shin, foot (+ racket bone on the right hand). Smooth weights blended over ~6 cm at shoulders, elbows, hips, knees (no rigid parts there). Head + hair + face shell may stay rigid on the head bone.
- **Garments are their own surfaces** slightly offset from the body (1–4 mm), built with `LatheGeometry`/swept profiles, ≥ 24 radial segments, smooth normals:
  - Shorts: waistband + TWO separate leg tubes with a visible crotch split and a hem; flare slightly, end at ~mid-thigh (0.33 m), loose not tight.
  - Pleated skirt (looks 2, 6): lathe ring from waist to 0.30 m with 12–16 knife pleats (radius modulated by a sharp saw-tooth around the circumference), flares outward ~25%, white or grey per DESIGN.md.
  - Shirt: body tube, short sleeves as separate open tapered tubes with a hem lip; polos get a fold-over collar (2 flaps + band), raglan shirts get a contrasting sleeve **panel** = separate geometry or a material group, never vertex colour. Look 1's orange diagonal band = a thin separate strip mesh following the torso surface.
  - Colour boundaries come from separate meshes/material groups or a clean texture with ≥ 512 px; no per-vertex colour transitions.
- **Hair** as 4–10 smooth locks (tapered, curved swept tubes or sculpted ellipsoids) layered over a scalp cap: spiky (look 1: 7–9 swept spikes back/up), ponytail + side bangs + tie (2), neat side-part short with a fringe layer (3), bob with fringe and a backwards cap (4), curly volume of 20–30 small spheres merged on a cap (5), low bun + clip + front fringe (6). Each lock overlaps the scalp; nothing floats.
- **Material**: `MeshToonMaterial` with a 3-step `gradientMap` (soft steps: 0.55 / 0.8 / 1.0, NearestFilter) plus a subtle rim (fresnel, ~15%) via `onBeforeCompile`. Colours bright and clean. Lights used ONLY by characters/props: one hemisphere + one directional (layers so the baked arena ignores them). No outlines, no halftone, no hatching, no comic frames. Faces stay the 4 PNG decals.
- Proportions: DESIGN.md ruler table (H 1.15 m, 3 heads).
- Budget: ≤ 4 draw calls and ≤ 6k triangles per character; skinning is cheap at 2 characters.

## 2. Feel + animation (P13)
- `MOVE.run` × 1.15 (4.3 → 4.95), walk × 1.15. Warm-up rule unchanged.
- Hit forgiveness (keep it fair): `CHAR.reach` 0.62 → 0.70; hit volume = vertical capsule (half-height 0.25 m, +0.15 m while airborne); `SWING.active` 0.16 → 0.20 s; input buffer: a release up to 0.12 s before the shuttle enters reach still connects; magnet assist: shuttle within reach × 1.3 during the active window → hit with power q × 0.85 and +0.3 m aim error. Bot uses the same numbers.
- Run cycle: stride length from speed, cadence ≤ 2.8 Hz at full run (was a fast leg spin), vertical bob ≤ 3 cm, pelvis rotation ±8°, forward lean up to 8° eased by acceleration, arms swing opposite legs, knees flex on contact. Blend states with critically-damped smoothing (no snapping); all pose changes eased; animation evaluated every rendered frame (60 fps), physics unchanged.
- Setting `Kiểu động tác`: `Tự nhiên` (default), `Năng động` (bigger arm swing, +lean, snappier swings), `Nhẹ nhàng` (smaller motions). Visual only, saved.

## 3. Arena (P10)
Add, all baked, merged and instanced: filled crowd in the stands (low-poly seated people as instanced tiny capsules in 6–8 shirt colours, 60–80% occupancy; FACELESS — no eyes, mouth or face decals, just skin-tone heads + hair caps), sponsor-free banners and flags hanging from the roof trusses, roof trusses + light rigs, scoreboard on the far wall (static), side courts' green mats partly visible left/right, chairs/coolers/towels at the benches, line judge chairs, ad-free boards around the court in soft colours, subtle floor reflections baked as lighter patches. Keep palette of DESIGN.md; no text logos of real brands.

## 4. Controls (P11)
- **Right stick = elastic slingshot.** No stick knob/ring look: a soft anchor ring (base) + a centre bead; 3–4 dashed elastic strands link bead to ring; strands stretch (dash spacing grows, thickness thins with pull) and tint warmer with power. On release: bead springs back with one overshoot (damped spring, ζ ≈ 0.35, settles < 350 ms) and the strands twang (short dash wobble). Swing fires at release as before. Render in a single canvas/SVG layer, transform-only animation.
- **Mirrored diagonal aim**: shot aimX = −(stick x) × 2.3 m (drag right → shuttle goes diagonally LEFT; drag left → RIGHT). Up/down meaning unchanged.
- **Default layout**: move stick bottom-left, swing slingshot bottom-right, same height. `Nhảy` and skill button stacked above the right stick, offset toward the right edge (thumb arc), never in the centre.
- **`Tùy chỉnh nút`** (in settings): edit mode over a live court preview; drag any control (move stick zone, swing stick, `Nhảy`, skill, pause) anywhere; snap to an 8 px grid; keep inside safe areas; `Mặc định` reset; `Lưu`. Positions saved as % of screen in the save file (per-orientation key).

## 5. Skill fixes (P12)
- Bot gets a random skill each match from Normal + Rare only (never Master or Legendary/`void`); still none in `Không sử dụng skill`.
- Void: while the court is square, ALL shot solving (player, bot, Flash returns, assists) targets inside the current bounds (|z| ≤ 3.05 minus 0.3 m margin, |x| ≤ singles minus 0.2 m); depth tables are rescaled to the shrunken half; giant's extra power raises speed via elevation solve, never extends depth past the line. Restore after Void ends.
- Skill title: on activation show the skill name in Vietnamese (`strings.js`) in a display font with full diacritics (Be Vietnam Pro 800 or Baloo 2 800 — check ầ ữ ặ render), slam-in scale 1.4 → 1 with slight overshoot, coloured soft glow per tier (Normal teal, Rare blue, Master violet, Legendary gold), holds 0.6 s, fades up; Legendary adds a short screen-wide streak. DOM overlay, transform/opacity only, ≤ 1 at a time.

## 6. UI, graphics, network, mobile (P14)
- Re-skin menu and HUD like a shipped mobile sports game: big rounded cards, layered soft shadows, playful but clean. One SVG icon set (≈ 20 icons: play online, bot, practice, upgrade, skills, locker, settings gear, coin `Xu`, stamina, jump, pause, sound, graphics, network, lock (shared), edit layout, back, copy, check) — 2-tone soft colour fills with rounded strokes, consistent 24 px grid; no emoji, no monochrome line-only set.
- `Đồ họa`: 3 big buttons `Thấp` / `Trung bình` / `Cao` mapped to quality tiers L/M/H (perf.md). First launch preselects from device detection; once the player chooses, the governor may only lower render scale inside that tier, never change tier. `Tiết kiệm pin` stays.
- Online `Kết nối`: `Chung mạng` (PeerJS P2P, lowest latency) / `Khác mạng` (relay via `worker/relay.js`). Shown on the online screen (default `Chung mạng`, remembered) and in settings. If `RELAY_URL` is empty, `Khác mạng` is disabled with "Chưa cài máy chủ trung chuyển". Deploy: if `CLOUDFLARE_API_TOKEN` exists in the env, `npx wrangler deploy` in `worker/`, put the URL in `src/net/config.js`, commit. Both players must use the same mode (host's choice wins, shown to guest).
- Mobile: on the first tap that starts a mode (Android/Chrome), `document.documentElement.requestFullscreen({navigationUI:'hide'})` then `screen.orientation.lock('portrait')` (catch errors). Re-request after returning from background. iOS: no fullscreen API on iPhone → keep the existing focus layout; landscape shows a small "Xoay dọc để chơi" overlay. Settings toggle `Toàn màn hình` (default on).
