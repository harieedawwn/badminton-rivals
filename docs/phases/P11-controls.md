Status: CLAIMED 06:00Z 2026-12-12
Needs: —
Touches: src/input/**, src/ui/hud/**, src/game/shots.js (aim sign only), src/ui/screens/settings.js (HUD editor entry), src/meta/**
Model: Sonnet 5.5 · medium — exact spec; feel already defined
Chain: no
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §4; skills: web-ui-multidevice
## Do
Elastic slingshot right stick, mirrored diagonal aim, new default layout, `Tùy chỉnh nút` HUD editor with save (upgrade2.md §4).
## Done when
- [ ] vitest: drag right → aimX < 0 (shuttle goes left), drag left → right; layout save/load/reset
- [ ] Playwright: editor drags each control, reloads, positions persist; no control overlaps another or leaves the safe area at 360×740 and 430×932
- [ ] release animation: snap-back with one overshoot settles < 350 ms (assert the spring function)
## Log
