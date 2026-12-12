Status: CLAIMED 01:57Z 2026-12-12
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
- [ ] report lists every spec section as PASS/FIX with evidence
- [ ] all tests green after fixes; `[deploy]`
## Log
