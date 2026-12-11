# Badminton: Rivals

Portrait (9:16) 3D badminton for phone browsers. Three.js r171, vanilla ES modules, Vite. Smooth stylised 3D (Switch Sports feel), no outlines, no realistic faces. UI text is Vietnamese and uses the locked glossary in `docs/spec/blueprint_vi.md` §2 exactly (`Đập`, `Phông cầu`, `Bỏ nhỏ`, `Tạt ngang`, `Xu`, `Skills`, `Không sử dụng skill`…). Game title everywhere: **Badminton: Rivals**.

## Commands
- `npm run dev` (background it) · `npm run build` · `npm test` (vitest, physics/rules) · `npm run e2e` (Playwright, `$CHROME_PATH`)
- SFX: `python3 tools/sfx_badminton.py public/sfx` regenerates all game sounds + index.json (needs numpy, scipy, ffmpeg). Files are already committed; only rerun when changing a sound.

## Code map
- `src/config.js` all tunables (court, camera, movement, shots, bot, skills). Change numbers here, not in code.
- `src/strings.js` every UI string (Vietnamese). No literals in components.
- `src/physics/shuttle.js` deterministic shuttle core: Shot = (p0, v0, drag, gravity, gravityAfterApexMul, flags). Pure, no three.js.
- `src/render/` stage (camera/quality), arena (baked static world), characters, props, vfx
- `src/game/` player movement, shots, rally/rules, bot, modes
- `src/skills/` one file per skill + `registry.js`
- `src/net/` online (PeerJS transport, clock sync, events)
- `src/ui/` screens (DOM over canvas)
- `src/audio/` SFX engine
- `src/plugins/devMode.js` optional, auto-loaded by `import.meta.glob`; deleting the file must leave the game working

## Hard rules
- Physics never reads animation; animation never changes physics. Skills only transform Shot data or timeScale through `src/skills/` hooks.
- Slow-motion only from `src/game/slowmo.js`, only the 3 cases in docs/spec/skills.md.
- No background music. No arcade/bleep sounds.
- Performance budget in docs/spec/perf.md is a requirement, not a hint (low-end Android target).
- No popups/tutorials. First minute must be self-explanatory.
- Character faces = the 4 PNGs in `public/faces/` as decals; never model faces.

## Screenshots
Never Read single screenshots: tile them with `python3 tools/contact_sheet.py` (crop to the changed area) and Read only the sheet. "Unchanged" checks are text: shoot `before` from the clean checkout before editing, then `python3 tools/imgdiff.py before after`. Run servers in the background; kill any command running over 3 minutes.

## Pointers
Executor prompt: `docs/EXECUTOR_PROMPT.md` · cloud env: `docs/CLOUD_ENV.md`. Specs: `docs/spec/{game,skills,online,perf,audio,notes}.md`, look: `docs/DESIGN.md`, references: `reference/*.jpg`, phases: `docs/phases/`, user wishes: `docs/INBOX.md`.

## Compact instructions
Keep: current phase id + Done-when status, files touched, failing test names. Drop: logs, screenshots, exploration.
