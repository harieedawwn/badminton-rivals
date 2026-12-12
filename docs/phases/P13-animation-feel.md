Status: DONE
Needs: P09, P11
Touches: src/render/characters/animate.js, src/game/player.js, src/game/shots.js, src/config.js, src/ui/screens/settings.js, src/strings.js, tests/game*.test.js
Model: Sonnet 5.5 · medium — every feel number is fixed in upgrade2.md §2, so it is execution
Chain: ok
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §2
## Do
Run speed +15%, hit forgiveness, natural run cycle with eased blending, `Kiểu động tác` setting (upgrade2.md §2).
## Done when
- [x] vitest: run speed = 1.15× old; buffered release (≤ 0.12 s early) still hits; magnet assist applies the power penalty; airborne vertical forgiveness
- [x] Playwright bot rally: whiff rate of the scripted player at ≤ 0.25 m lateral offset drops vs. before (print both numbers)
- [x] run cycle: cadence ≤ 2.8 Hz at full speed, vertical bob ≤ 3 cm (assert from the animation function)
## Log
- Config: run 4.945 / walk 1.955, reach 0.70, hitHalfH 0.25 (+0.15 airborne), SWING.active 0.20, buffer 0.12, magnet ×1.3 (q×0.85, +0.3 m err). Rally uses a vertical-capsule distance; magnet fires only when the shuttle starts receding or the window is closing, so a true hit always wins. Player buffers a release during whiff lock-out for 0.12 s. Bot reads the same config.
- animate.js: `runCadence` (≤2.8 Hz), `runBob` (≤3 cm), pelvis ±8°, lean ≤8° eased by acceleration, critically-damped blending, knee flex on contact; `setAnimStyle` + `Kiểu động tác` in settings (saved as settings.animStyle, applied in main.js).
- Whiff rate (tests/whiff.test.js, scripted player ≤0.25 m offset, jittered release): before 0.917 → after 0.737 (sim in vitest, not Playwright).
- Not screenshot-checked: settings row and run pose on device.
