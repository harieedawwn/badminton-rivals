Status: CLAIMED 2026-12-11 23:52 UTC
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
- [ ] tests/skills.test.js covers every row of the conflict table
- [ ] slow-mo requests outside the 3 kinds throw in dev
- [ ] contact sheet: freeze pane vs reference, Void square court, fire smash (≤ 6 shots)
## Log
