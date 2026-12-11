# Game spec (English working spec; Vietnamese source of truth: blueprint_vi.md)

## Coordinates
Metres. X = court width, Z = length; near player on +Z (0 → 6.7), opponent on −Z. Net at Z = 0, height 1.55 posts / 1.524 centre. Singles lines x = ±2.59 are the in/out lines for all modes (singles game).

## Controls (portrait)
Left joystick — floating, spawns where the left thumb lands in the left half of the control zone.
- WHEN input starts IF speed < `MOVE.movingThreshold` THE SYSTEM SHALL move at `MOVE.walk` for `MOVE.warmup` (0.15 s), then accelerate (`MOVE.accel`) to run speed.
- WHEN input changes direction IF speed ≥ threshold THE SYSTEM SHALL redirect velocity instantly, keeping magnitude (no new warm-up).
- WHEN released THE SYSTEM SHALL stop within `MOVE.brakeTime` (0.08 s) — this triggers the shoe-brake squeak when speed > 2.5 m/s; direction flips > 100° at speed trigger the short squeak.
- Full deflection > 0.85 = sprint, drains `MOVE.sprintDrain` stamina/s; at 0 stamina run speed × 0.7.
Right joystick — fixed, short (46 px travel), release-to-swing.
- Release with magnitude < `SWING.deadZone` → `Bỏ nhỏ` / đỡ gọn.
- Up (within ±60° of up) → `Phông cầu`, depth scales with pull.
- Down → `Đập` when contact height ≥ 1.45 m (normally needs a jump) and pull ≥ 0.7; otherwise `Tạt ngang`.
- Sideways component aims x (±2.3 m at full).
- Swing is active `SWING.active` (0.16 s) after release; if the shuttle never enters the hit sphere → whiff: 0.3 s lock, racket swish sound, no hit.
`Nhảy` button: tap = `JUMP.v0`; holding adds `holdAccel` for up to `holdMax` → higher jump. Costs stamina.
Skill button: one skill per match; shows cooldown ring / cost; dimmed when unusable; hidden in `Không sử dụng skill`.

## Hitting & power
Hit sphere centre = player position + forward/side offset by stick x, height `CHAR.baseContactH` (+ jump height); radius `CHAR.reach` (× skill multipliers). Shot is solved by `src/physics/shuttle.js` (`solveBySpeed` for drop/clear/drive/serve, `solveByElevation` for smash). Power factor q: 1.0 when feet are within the ring's sweet radius at contact, linearly down to 0.6 at 1.2 m; q scales depth & speed and adds aim error (σ = (1−q) × 0.8 m). Stats multiply on top (below). Contact below 0.35 m = `Cứu cầu` callout + tense face.

## Landing preview ring
Shown on the receiver's half at the predicted landing point (from the trajectory, never re-simulated per frame). Radius shrinks from `RING.maxR` to the sweet radius as time-to-land goes to 0. Hidden when `shot.flags.hidePreview`. Stamina arc = a floor ring segment around the player's feet (green → amber → red).

## Rules (singles, rally point)
- Serve from the right service court on even server score, left on odd; serve must be underhand (contact < 1.15 m) and land diagonally beyond the short service line. Faults → point.
- Shuttle landing out, hitting the net and falling on the hitter's side, or landing in the hitter's own half → point to the other side. Callouts `Ra ngoài`, `Chạm lưới`.
- Win at `MATCH.winPoints` (11 or 21, chosen in setup), win by 2, cap 30 at 21 (cap 15 at 11). Callouts `Điểm set` (game point), `Điểm trận` (match point) shown when serving at it; `Đổi giao` when service changes.
- Point pause `MATCH.pointPause`, then auto-reset positions.

## Modes
- `Đấu Bot`: setup sheet before the match — `Không sử dụng skill` toggle, difficulty `Dễ / Trung bình / Khó / Cao thủ`, points `11 / 21`. Bot uses the same physics + controller API as a human (it outputs stick intents), skill choice random from unlocked-for-bot pool unless no-skill.
- `Tập luyện`: endless shuttles (new feed 0.8 s after each landing, no pickup), quick panel inside the court (top, collapsible): bot `Đứng yên / Di chuyển đỡ cầu / Bắn cầu bổng tập đập`, toggles `Hồi Thể lực tức thì`, `Hồi chiêu tức thì`, and the skill picker. No score.
- `Đấu Online`: see online.md.
- In-match: `Tạm dừng` (offline only) → `Chơi lại`, `Về sảnh`.

## Bot AI (src/game/bot.js)
Reads the current trajectory, picks an intercept point where the shuttle descends through its contact height, moves there with reaction delay and speed from `BOT.levels`, adds aim error, chooses shot by situation (high ball near net → smash at `smashRate`, deep ball → clear/drop mix, low ball → drive/lift), returns to base after hitting. `Robot` skill reuses this AI at `Trung bình`, biased to safe clears (smashRate × 0.4).

## Progression (Xu)
- Earn: win 60, loss 20, +2 per point won (bot/online). Practice earns 0. `Dễ` bot × 0.5, `Cao thủ` × 1.5.
- Stats 0–10 each, cost `40 × 1.35^level` Xu:
  - `Lực tay`: +3%/lv shot speed & clear depth cap.
  - `Tốc độ`: +2.5%/lv run speed, warm-up −0.006 s/lv.
  - `Thể lực`: +6%/lv stamina max, +5%/lv regen.
  - `Cổ tay`: +6%/lv sweet radius, −6%/lv drop/angle error.
  Online: stats apply (it is the progression game) except in rooms created with `Không sử dụng skill`, where stats are ignored too (pure skill).
- Unlocks: look 1 free; looks 2–6 cost 150 / 200 / 250 / 300 / 400. Skills: `Tên lửa gió` free; Normal 250, Rare 600, Master 1400, Legendary 3500. Locked items show the shared SVG lock + price.
- Save: localStorage `br.save.v1` (name, xu, stats, unlocks, chosen look, chosen skill, settings), versioned, with try/catch fallback to memory.

## First run
Name entry sheet (one field, 2–16 chars, Vietnamese diacritics allowed, `Bắt đầu`), then the menu. No tutorial; the first `Tập luyện` shows faded ghost labels under the sticks (`Di chuyển`, `Vung vợt`) until each stick is used once.

## Menu (strings exactly)
Title `Badminton: Rivals`; buttons `Đấu Online`, `Đấu Bot`, `Tập luyện`, `Nâng cấp`, `Skills`, `Tủ đồ`; gear icon → settings (sound volume, `Tiết kiệm pin` toggle, and — only when the plugin exists — `Dev Mode`).

## Dev Mode (src/plugins/devMode.js)
Self-registering plugin: adds the `Dev Mode` switch to settings; when on, `progress.getEffective()` returns all looks, all 9 skills, stats 10/10/10/10, Xu 999999 — without writing them to the real save. Core exposes only `registerSettingsItem()` and `registerProgressOverride()`. Test: delete the file → build + e2e still pass.
