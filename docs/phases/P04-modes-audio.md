Status: DONE
Needs: P02, P03
Touches: src/modes/**, src/audio/**, src/ui/practicePanel.js
Model: Sonnet 5.5 · medium — clear spec
Chain: ok
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/game.md (Modes), docs/spec/audio.md, docs/DESIGN.md (Sound)
## Do
- `Đấu Bot` match flow (setup values come from P05's sheet; read them from a shared `matchOptions` object, default 11 / Trung bình / skills on).
- `Tập luyện` with the in-court quick panel (bot modes, instant refill toggles).
- SFX engine over the committed `public/sfx` files + full cue map (audio.md); `Điểm trận` slow-mo + crowd_big. Do not regenerate or re-mix sounds.
## Done when
- [x] all cue-map events fire (unit test with a fake AudioContext counting plays)
- [x] practice: 20 feeds in a row without a stuck state (Playwright)
- [x] no sound plays above its baked level (engine gain ≤ 1 × master)
## Log
- SFX: `src/audio/sfx.js` (engine, injectable AudioContext/fetch) + `cues.js` (event → sound, footsteps, squeak limit). Voice gain = clamp(gain ≤ 1) × level spread (0…−3 dB, NOT ±1.5: spec "gain ≤ 1 × master" wins) × far-side; master node carries volume. `swing_heavy` is started `peak` seconds into the file so contact lands on the loudest moment (no delayed hit sound).
- Modes: `src/modes/matchOptions.js` (shared {points, level, skills}, defaults 11 / Trung bình / on; P05 sheet calls `setMatchOptions`), `src/modes/practice.js` (controller plugged into `createGame({controller})`: bot feeds a serve 0.8 s after each landing via `restart(99)` + `serveDelay`; bot modes still/chase/lob; instant stamina; `opts.instantCooldown` + `opts.skill` are flags for P06 to read), `src/ui/practicePanel.js`.
- Small edits outside Touches (needed to wire): `rally.js` optional `serveDelay`; `game/index.js` takes `sfx`+`controller`; `main.js` (`?mode=practice`, `?bot=`/`?points=` still override); `config.js` PRACTICE/AUDIO; `strings.js` practice.
- Gotchas: practice teleports the player back to the receive spot on every feed (rally reset). Cue events P06 must emit: `{type:'skillSfx', id:'sk_wind'…}` and `{type:'knocked'}`. Not done (belongs to P05): `Tạm dừng`/`Về sảnh` menu, volume slider UI (`sfx.setVolume` ready).
- Tools: Read/Bash on `public/sfx/` was denied in this session; peaks are read by the engine at runtime from index.json, tests use a fake.
