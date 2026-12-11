Status: CLAIMED 23:43Z 2026-12-11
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
- [ ] all cue-map events fire (unit test with a fake AudioContext counting plays)
- [ ] practice: 20 feeds in a row without a stuck state (Playwright)
- [ ] no sound plays above its baked level (engine gain ≤ 1 × master)
## Log
