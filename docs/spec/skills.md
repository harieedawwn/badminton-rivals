# Skills spec

## Architecture (no conflicts by construction)
```
stick release → ShotIntent {kind: drop|clear|drive|smash|serve, power, aimX, contact}
   → activeSkill.modifyIntent?(intent, ctx)          (pure)
   → solver (src/physics/shuttle.js) → Shot {p0, v0, drag, gravity, gravityAfterApexMul, flags, type, visualAnimation}
   → activeSkill.modifyShot?(shot, ctx)              (pure; may set flags.hidePreview / unblockableByNormalHit / fire)
   → broadcast ShotEvent (online) → both sides build the same trajectory
visualAnimation is played by the character animator only; actualShot is the Shot. They never read each other.
```
Skill module shape (`src/skills/<id>.js`, registered in `registry.js` with one line):
`{ id, tier, nameVi, cost: {stamina?|cooldown?|charge?}, duration?, canActivate(ctx), onActivate(ctx), onTick(ctx, dt), onEnd(ctx), modifyIntent?, modifyShot?, onIncomingShot?(shot, ctx), modifiers?: {reach, runSpeed, power, gravityMul, scale} }`
`ctx` gives read-only match state + effect helpers (vfx, sfx, slowmo request, face). Effects that change global time go through `slowmo.request(kind)` which rejects anything not in the allowed list.

Max one skill per player per match. In `Không sử dụng skill` the skill button, cooldown UI and Void meter are not rendered and skills are never instantiated.

## The 9 skills (numbers live in config.SKILLS)
| Tier | Skill | Cost | Effect |
|---|---|---|---|
| Normal | `Tên lửa gió` (starter) | 30 stamina, cd 8 s | Next shot: auto-tuned power/height, `gravityAfterApexMul` 2.0 → drops a beat early; 3D wind trail. |
| Normal | `Robot` | cd 30 s, lasts 9 s | Look turns white/grey (material swap), bot AI `Trung bình` safe-biased drives the player; pressing the button again ends early. |
| Rare | `Flash` | 25 stamina, cd 12 s | Only when the incoming shuttle is descending, 0.3–2.2 m high and not reachable by running before it lands (time-to-land < distance/runSpeed). Teleport to the hit point, auto return (drive, speed × 1.15), 0.3 s recovery. Invalid timing: no teleport, no cost. The only counter to `Cầu lửa`. |
| Rare | `Vợt khổng lồ` | 30 stamina, cd 18 s, 7 s | Racket head (not handle) scales to 2.4×, slightly bigger than the body; reach × 1.9. |
| Rare | `Vô hạn thể lực` | cd 22 s, 7.5 s | No stamina use; run × 1.15, power × 1.12; jump unchanged. |
| Master | `Cầu lửa` | 68% stamina, cd 20 s | 0.5 s racket-on-fire tell, then next shot (best as jump smash): speed × 1.6, flags hidePreview + unblockableByNormalHit + fire. A normal hit on it = `racket knocked` (sound + racket flies, no return) → point. 0.22 s slow-mo at the jump apex if jumping, released the instant the shuttle leaves the racket. |
| Master | `Ảo ảnh` | 40 stamina, cd 18 s, 6 s | hidePreview; visual ≠ actual: pull down = smash animation (+0.25 s slow-mo at apex) but actual is a dead net drop; pull up = soft drop animation but actual is a fast flat attack clear to the baseline. |
| Master | `Đầu xạ Chú pháp` | 60 stamina, cd 25 s | Disabled while the opponent is airborne. Slow-mo; chain of glowing blue 3D chevrons shows ONE random direction (seeded). Both players have 0.5 s (real time) to push the left stick that way (≥ 0.6 deflection, within ±35°). Failure → flattened (`scale.z = 0.02`) inside a thin blue glass pane for 1.75 s, face stays `normal`, no input. Pane shatters on release. |
| Legendary | `Void Badminton` | own meter: +4 per smash ≥ 30 m/s, +8 per point won, max 100 | Hard cut: arena hidden, black void; court mat animates (0.6 s) to a 6.1 × 6.1 square (each half 3.05 deep; physics bounds follow); gravity × 1.6; activator scales to 1.45 (body + racket), reach × 1.45, run × 1.2 for 9 s. A second Void can't start while one is active. |

## Slow-motion (only these, via src/game/slowmo.js)
1. `apexSmash`: 0.2–0.25 s at 0.3× at the jump apex for `Cầu lửa` / `Ảo ảnh` smash animation.
2. `chantActivate`: `Đầu xạ Chú pháp` intro (0.35× for 1.2 s game time, reflex window measured in real time).
3. `matchPoint`: 0.25× for 1.1 s when the shuttle lands to end the match.
Normal rallies never slow down. Online: slow-mo is scheduled at a shared match time (online.md).

## Conflict table (must hold; tests in tests/skills.test.js)
- Fire vs Flash: Flash return is allowed and resets fire flag.
- Fire vs Giant racket / Infinite stamina / Robot: still a normal hit → knocked.
- Illusion visual never changes trajectory; preview hidden for both visual types.
- Chant while opponent airborne: button disabled; if opponent jumps during the intro, the reflex still runs.
- Frozen player cannot activate skills; their cooldowns keep ticking.
- Robot during freeze: frozen wins (AI paused).
- Void: one at a time; ends early if the match ends; court bounds restore after the rally.
