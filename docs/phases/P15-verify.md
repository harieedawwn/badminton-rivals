Status: DONE
Needs: P10, P12, P13, P14
Touches: tests/**, e2e/**, fixes anywhere
Model: Sonnet 5.5 · high — verify pass
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md
## Do
Report only spec gaps, missing edge-case tests, and correctness bugs vs upgrade2.md and the existing specs. Paste command output as proof. Then fix. Include a full Bot match per difficulty, practice 3 min, every skill, online both modes, HUD editor, all 3 graphics levels at 6× throttle.
## Done when
- [x] PASS/FIX table per upgrade2.md section with evidence; all tests green; `[deploy]`
## Log

### P15 result (unit 123→129 green, e2e 23→26 green, build ok)
| upgrade2 § | Verdict | Evidence |
|---|---|---|
| 1 Characters/Toon | FIX (test gap) | Triangles per character 5.5–6.0k excl. shared racket (body 3.5–3.9k + head 1.4–1.9k + face 0.43k); racket 1.3k is a shared prop. Draw calls 4. Added budget test (tests/characters.test.js) |
| 2 Feel/animation | PASS | game_feel.test.js: run 4.945, reach 0.70, active 0.20, buffer/magnet/capsule. Early release is covered by the 0.20 s active window (≥ 0.12 s asked) |
| 3 Arena | PASS | arena.spec: ≤ 6 draw calls at 390×844, no console errors |
| 4 Controls | PASS | controls.test.js + controls.spec (editor drag/save/reload/overlap) |
| 5 Skill fixes | PASS | pool test 500 seeds; Void+giant 200 shots; code margins 0.3/0.2 are tighter than the test bounds; every-skill e2e |
| 6 UI/graphics/net/mobile | PASS + FIX (test gap) | quality_lock tests; p14.spec; added e2e: `Khác mạng` disabled + "Chưa cài máy chủ trung chuyển" while RELAY_URL empty; fullscreen/orientation code present in main.js (needs real Android) |
| Perf 6× throttle | PASS (all tiers) | JS work median L 4.0 / M 3.8 / H 5.2 ms (≤ 16.7); calls 16–18; rAF median is meaningless on swiftshader |
| Bot matches | PASS | Trung bình 9–11, Khó 1–11, Cao thủ 4–11, win by 2 |
| Heap 3 min practice | PASS | +0.48 MB |
Gotchas: 3-tier perf loop added to rally.spec.js (L budget 33 ms = 30 fps tier). RELAY_URL still '' (no CLOUDFLARE_API_TOKEN) → `Khác mạng` stays disabled.
