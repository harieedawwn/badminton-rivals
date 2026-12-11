Status: DONE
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
- [x] delete `src/plugins/devMode.js` in a temp copy → build + e2e pass
- [x] every visible string comes from `src/strings.js`; glossary terms match blueprint_vi.md §2 exactly (test)
- [x] 360×740 and 430×932 contact sheet: no overflow (qa-fixture), targets ≥ 44 px
## Log
- Done: `src/meta/{save,progress,hooks,catalog,plugins}.js`, `src/ui/icons.js`, `src/ui/screens/*` (nameEntry, menu, upgrade, skills, locker w/ 3D preview, botSetup, settings, router), `src/plugins/devMode.js`; config `PROGRESS`, strings `T`; main.js shows menu unless test params (?bot ?points ?seed ?fast) are present. tests/meta.test.js (glossary, save, economy), e2e/meta.spec.js (360×740 + 430×932, targets ≥44px, no overflow, Dev Mode, deleted-plugin copy passed 7/7).
- Gotchas: `Đấu Online`/`Tập luyện` call `actions.online/practice` (practice = plain match until P04; online until P07). No "Về sảnh" back to menu yet (needs `screens.start()` call from P04 result UI). Stats/xu are not yet applied to gameplay or awarded after a match: P04/P06 should call `progress.award({won,pointsWon,level,practice})` and read `progress.getEffective().stats`. Locker preview uses its own small WebGL canvas, disposed on leaving.
