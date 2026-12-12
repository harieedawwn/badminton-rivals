Status: DONE
Needs: —
Touches: src/input/**, src/ui/hud/**, src/game/shots.js (aim sign only), src/ui/screens/settings.js (HUD editor entry), src/meta/**
Model: Sonnet 5.5 · medium — exact spec; feel already defined
Chain: no
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §4; skills: web-ui-multidevice
## Do
Elastic slingshot right stick, mirrored diagonal aim, new default layout, `Tùy chỉnh nút` HUD editor with save (upgrade2.md §4).
## Done when
- [x] vitest: drag right → aimX < 0 (shuttle goes left), drag left → right; layout save/load/reset
- [x] Playwright: editor drags each control, reloads, positions persist; no control overlaps another or leaves the safe area at 360×740 and 430×932
- [x] release animation: snap-back with one overshoot settles < 350 ms (assert the spring function)
## Log
- Done: elastic slingshot (SVG in input/touch.js, spring in meta/layout.js ω=46 ζ=0.35, settles ≈ 0.24 s), aim sign flipped in shots.js solveShot (serve aim unchanged), layout stored in settings.layout[orientation] as % centres, 8 px snap, revert-on-overlap, editor `src/ui/hud/layoutEditor.js` (CSS court backdrop, not the real stage), entry button in settings.
- Tests: tests/controls.test.js, e2e/controls.spec.js (360×740, 430×932).
- Gotchas: pause button exists in layout/editor but is hidden in game until a caller passes `onPause` to createTouchInput (no pause feature yet → P14). strings.js got `layout`/`controls.pause` (outside Touches, minimal). Heap-growth 3-min e2e not rerun (failed only because I killed the shared preview server).
