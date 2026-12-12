Status: CLAIMED 06:15Z
Needs: —
Touches: src/skills/**, src/game/bot.js, src/game/index.js, src/render/vfx/skillTitle.js, tests/skills.test.js
Model: Sonnet 5.5 · medium — small logic fixes + one text effect
Chain: ok
Deploy: no · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §5
## Do
Bot random skill without Master/Legendary, Void shots stay inside the shrunken court, skill-name title effect (upgrade2.md §5).
## Done when
- [ ] tests: 500 seeded bot matches never get a Master or Legendary skill; during Void, 200 random shots by the giant land inside |z| ≤ 3.05 (or are clear misses by power error < 3%)
- [ ] contact sheet: title effect frames at 0/150/400 ms
## Log
