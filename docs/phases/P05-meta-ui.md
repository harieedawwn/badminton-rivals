Status: CLAIMED 23:44Z 2026-12-11
Needs: P01
Touches: src/ui/screens/**, src/meta/**, src/plugins/**, src/ui/icons.js
Model: Sonnet 5.5 · medium — screens from a clear spec
Chain: ok
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/game.md (Progression, First run, Menu, Dev Mode), docs/DESIGN.md (UI); skills: art-direction, web-ui-multidevice
## Do
- Name entry, main menu, `Nâng cấp`, `Skills` (9 cards by tier, shared lock SVG, price), `Tủ đồ` (6 looks, 3D preview using `createCharacter` when present), Bot setup sheet, gear settings.
- Save system `br.save.v1` with migration hook; Xu economy.
- `src/plugins/devMode.js` + the two registration hooks; glob auto-load.
## Done when
- [ ] delete `src/plugins/devMode.js` in a temp copy → build + e2e pass
- [ ] every visible string comes from `src/strings.js`; glossary terms match blueprint_vi.md §2 exactly (test)
- [ ] 360×740 and 430×932 contact sheet: no overflow (qa-fixture), targets ≥ 44 px
## Log
