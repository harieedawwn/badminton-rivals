# Audio spec (SFX only — never add music)

Source of all sounds: `tools/sfx_badminton.py` (procedural, physically modelled, no samples, no licences). Direction is locked in docs/DESIGN.md → Sound.

## Files (already generated and committed)
`public/sfx/<id>-<variant>.mp3` — mono, 48 kHz, 96 kbps, small dry room baked in, mix level baked in. `public/sfx/index.json` = {id: {variants, dur, peak (s, time of loudest moment), mixDb}}. Total ≈ 0.5 MB. Regenerate with `python3 tools/sfx_badminton.py public/sfx`.

## Engine (src/audio/sfx.js)
- Unlock on first pointerdown; `navigator.audioSession.type = 'playback'` for the game.
- Play every file at gain 1 × master volume (the mix is baked); only far-side treatment and ±1.5 dB variance change it.
- `sfx.play(id, {x, z, force, gain})`: picks the next variant (round-robin, never the same twice), playbackRate 1 ± 3%, level ± 1.5 dB; pan = x / 3; far side (z < 0): gain × lerp(1, 0.45, −z/6.7) and lowpass lerp(16k, 4k).
- Racket hits: `force` 0–1 picks hit_soft (< 0.3) / hit_med (< 0.75) / hit_hard; jump smash = swing_heavy (peak aligned to contact: start it `peakTime` early) + hit_hard + flyby.
- Rate limits: footsteps follow run cadence (0.165 s at full run, not during warm-up), squeak at most every 0.35 s.
- Volume slider in settings; mute when hidden.

## Cue map
| Event | Sound |
|---|---|
| serve | serve |
| `Bỏ nhỏ` / block | hit_soft |
| `Phông cầu`, `Tạt ngang` | hit_med (force by power) |
| `Đập` | hit_hard (+ swing_heavy if jumping, + flyby) |
| opponent hits (far side) | same ids, far-side treatment |
| whiff | swing_light |
| brake / sharp turn | sq_brake / sq_turn |
| running | steps |
| jump / land | jump / land |
| net / floor | net / floor |
| fire ball returned normally | knocked |
| skills | sk_wind, sk_windshot, sk_robot, sk_flash, sk_giant, sk_stamina, sk_fire, sk_fireshot, sk_illusion, sk_slow, sk_freeze, sk_shatter, sk_void |
| point won | crowd (bot/online only) · match won: crowd_big |
| menu buttons | ui_tap |
