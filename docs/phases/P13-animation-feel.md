Status: CLAIMED 06:19Z
Needs: P09, P11
Touches: src/render/characters/animate.js, src/game/player.js, src/game/shots.js, src/config.js, src/ui/screens/settings.js, src/strings.js, tests/game*.test.js
Model: Sonnet 5.5 · medium — every feel number is fixed in upgrade2.md §2, so it is execution
Chain: ok
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §2
## Do
Run speed +15%, hit forgiveness, natural run cycle with eased blending, `Kiểu động tác` setting (upgrade2.md §2).
## Done when
- [ ] vitest: run speed = 1.15× old; buffered release (≤ 0.12 s early) still hits; magnet assist applies the power penalty; airborne vertical forgiveness
- [ ] Playwright bot rally: whiff rate of the scripted player at ≤ 0.25 m lateral offset drops vs. before (print both numbers)
- [ ] run cycle: cadence ≤ 2.8 Hz at full speed, vertical bob ≤ 3 cm (assert from the animation function)
## Log
