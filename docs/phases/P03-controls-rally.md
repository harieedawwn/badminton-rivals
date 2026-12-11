Status: CLAIMED 23:24Z 2026-12-11
Needs: P01
Touches: src/game/**, src/input/**, src/ui/hud/**, tests/game*.test.js
Model: Opus 5.5 · medium — game feel and touch controls can't be fully specified
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/game.md (Controls, Hitting, Ring, Rules, Bot); skills: web-ui-multidevice
## Do
- Input layer: floating left stick (warm-up/instant-redirect/brake per WHEN…SHALL), short right stick release-to-swing, `Nhảy` hold, skill button placeholder; multi-touch safe; ghost labels on first use.
- Player controller (stamina arc, whiff lock), hit detection, shot solving with power factor, landing ring, callouts.
- Rally + rules + scoring + bot (4 levels). Use placeholder capsules if P02 is not merged yet; switch to `createCharacter` when it is.
- `src/game/slowmo.js` with the 3 allowed kinds (only matchPoint used now).
## Done when
- [ ] vitest: warm-up only from standstill; instant redirect while moving; whiff lock 0.3 s; scoring/serve rules (win by 2, caps)
- [ ] Playwright scripted rally vs `Dễ` bot reaches 11 points without errors (inject stick intents via a test hook)
- [ ] median frame ≤ 16.7 ms at 6× CPU throttle, 390×844
## Log
