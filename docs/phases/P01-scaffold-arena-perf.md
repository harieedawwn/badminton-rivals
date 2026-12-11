Status: CLAIMED 2026-12-11T23:18:11Z
Needs: —
Touches: package.json, vite.config.js, index.html, src/main.js, src/render/**, src/strings.js, .github/**, tests/**, e2e/**
Model: Sonnet 5.5 · medium — clear spec, mostly setup + modelling from palette
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/perf.md, docs/DESIGN.md (Look, Camera), docs/spec/notes.md; skills: web-ui-multidevice
## Do
- Vite + three r171 + vitest + Playwright (use `$CHROME_PATH`). Scripts: dev, build, test, e2e. GitHub Pages deploy via Actions on commits containing `[deploy]` (base = repo name).
- Keep the pre-written `src/config.js`, `src/physics/shuttle.js`, `src/render/stage.js`; wire stage into `src/main.js` with a fixed-step loop (perf.md → Loop).
- `src/render/quality.js` governor exactly as perf.md (tiers, hysteresis, `Tiết kiệm pin` hook).
- `src/render/arena.js`: low-poly indoor arena matching `reference/arena_indoor_3d_empty.jpg` (wood floor + sun patches, green mat with lighter border, court lines texture, net with posts, umpire chair, benches, tiered teal stands on 3 sides, cream structure, banners, high ceiling with skylights). Bake lighting into vertex colours; MeshBasicMaterial; merge to ≤ 3 draw calls.
- Portrait column: on wide screens letterbox to 9:16 (centered); safe areas; `100dvh`.
- `src/strings.js` with every term from blueprint_vi.md §2 and the title `Badminton: Rivals`.
- vitest: shuttle tests (determinism: same Shot twice → identical pts; terminal velocity ≈ 7 m/s; solveBySpeed lands within 5 cm of target; net detection).
## Done when
- [ ] `npm run build` ok; `npm test` green
- [ ] contact sheet: 390×844 render next to `reference/gameplay_master_mockup_3d.jpg` (court position within ~5% of screen height, same palette)
- [ ] draw calls ≤ 6 for the empty arena (log `renderer.info.render.calls`)
- [ ] Pages URL live, in the report
## Log
