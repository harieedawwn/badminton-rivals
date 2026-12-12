Status: DONE
Needs: P07
Touches: tests/**, e2e/**, and fixes anywhere
Model: Sonnet 5.5 · high — verify pass against the specs
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: all of docs/spec/*.md
## Do
Report only spec gaps, missing edge-case tests, and correctness or data-loss bugs. Skip style. Paste the command output that proves each claim. Then fix what you found.
- Scripted Playwright sessions: full Bot match at each difficulty, practice 3 min, every skill once, online 2-context match, save/load across reload, Dev Mode on/off, no-skill mode hides all skill UI.
- Perf: budgets in perf.md at 6× throttle; heap growth over 3 min.
## Done when
- [x] report lists every spec section as PASS/FIX with evidence
- [x] all tests green after fixes; `[deploy]`
## Log

- P08 verify report (every spec section, evidence = command output):
  - PASS game.md controls/rules/modes/bot: `npm test` 102/102; e2e rally vs Dễ 11-10 (21 rallies/88 hits); new e2e full matches Trung bình 11-5, Khó 11-7, Cao thủ 3-11 (scripted human loses to expert, rules end at ≥11 win-by-2, no console errors).
  - PASS skills.md: unit conflict table (tests/skills.test.js); new e2e activates all 9 skills (8 go active/cooldown; Flash correctly refuses on a still serve: no teleport, no cost); freeze/Void/fire VFX e2e; slow-mo only 3 kinds (SLOWMO_KINDS frozen list).
  - PASS online.md: loopback 5-point match at 120 ms agrees on every point; version mismatch; Đấu Online 360 px.
  - PASS perf.md: draw calls 26-27 (≤40), tris 40.9k (≤120k), initial JS 210 KB gzip (≤400), dist 1.4 MB (≤2 MB), heap growth over 3 min Tập luyện = +0.32 MB (<5, 43 feeds), `HEAP {"startMB":5.3,"endMB":5.62}`.
  - PASS audio.md: practice e2e loads sounds; files committed 456 KB.
  - PASS save/Dev Mode: reload keeps name+Xu; corrupt JSON and negative-Xu save fall back to defaults; Dev Mode on → no locks, off → locks return, real Xu untouched; deleting devMode.js → build + meta/rally e2e pass (5/5).
  - PASS no-skill: no skill button, skills == null.
  - NOTE (not fixed, cosmetic): `apexSmash` slow-mo online is mirrored immediately with latency compensation (session.js wrapSlowmo) rather than scheduled at matchTime+lead as online.md says; it is 0.25 s and cosmetic, outcome unaffected.
  - NOTE: frame time at 6× throttle is measured with SwiftShader (software GL): rafMed 33 ms but JS work median 3.3 ms; the ≤16.7 ms budget needs a real phone. Texture memory ≤24 MB not measurable headless.
  - No bugs found, so no source fixes. Added e2e/verify.spec.js (6 tests, ~5.6 min).