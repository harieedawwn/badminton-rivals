Status: DONE
Needs: P04, P05
Touches: src/skills/**, src/render/vfx/**, src/game/slowmo.js
Model: Opus 5.5 · medium — 9 interacting mechanics + VFX feel
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/skills.md, docs/DESIGN.md, reference/vfx_frozen_2d_glass_pane.jpg; skills: art-direction
## Do
- Skill pipeline + registry, 9 skills, Void meter, cooldown/cost UI, bot skill use.
- VFX: wind trail ribbon, fire (racket + ball, additive particles), giant racket, white Robot tint, Flash blink, illusion ghost, chant chevrons + glass pane + shatter, Void hard cut + square-court animation. All within perf.md budgets (pooled).
## Done when
- [x] tests/skills.test.js covers every row of the conflict table
- [x] slow-mo requests outside the 3 kinds throw in dev
- [x] contact sheet: freeze pane vs reference, Void square court, fire smash (≤ 6 shots)
## Log
- 2026-12-12 P06 done. `src/skills/` = 9 skill files + `registry.js` + `manager.js` (cost/cooldown/canActivate, Shot hooks, chant reflex window, Void world, bot skill use) + `solve.js` (pure re-solve for fire/mirage). `src/render/vfx/` = pooled particles + ribbon trail + glow sprites (pools.js), chevrons/glass pane/shards (glass.js), wiring incl. Void hard cut + square mat + knocked racket (index.js).
- Minimal core hooks outside Touches (needed to plug skills in): rally `forceHit` (Flash), `knocked` event on a normal hit vs `unblockableByNormalHit`, animator/callout follow `shot.visualAnimation`; player `skillMods` kept apart from bot `mods`; shots read `intent.gravity` and scale depth by the live `COURT.halfLen` (Void); touch skill button (tap / `E` / `inject({skill})`, cooldown ring, stamina cost badge, purple Void meter); main passes `skill`, `?skill= ?botSkill= ?noskill=1`, owned skills to the practice panel, `stage.arena`.
- slowmo.js: `createSlowmo({strict})`, strict = import.meta.env.DEV → unknown kinds throw; `chantActivate` 1.2 s is game time (→ 3.4 s real at 0.35×).
- Gotchas: Void mutates `COURT.halfLen` (6.7 ↔ 3.05) — restore happens after the rally / on match end / game.dispose(). Bot skill = random from all 9 (seeded) unless `Không sử dụng skill`. `Vợt khổng lồ` scales the whole racket mesh (handle too): characters/ API has no head-only scale.
- Checked: vitest 95/95 (skills.test.js covers every conflict row + bot-vs-bot run per skill), e2e 10/10 at 360×740 (freeze 25, Void 23, fire 27 draw calls), 6× CPU rally work median 3.7 ms. One contact sheet (freeze vs reference, chevrons, Void, fire tell/shot); fire colours made deeper orange after it (not re-shot).

