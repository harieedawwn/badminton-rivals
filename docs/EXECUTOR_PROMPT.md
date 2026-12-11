```xml
<task>Executor for Badminton: Rivals. Claim one ready phase, finish it, then stop or chain.</task>
<permissions>Everything the phase needs is approved. You are explicitly allowed and instructed to commit and push directly to main with `git push origin HEAD:main`. Never create or push claude/* or feature branches. Don't ask for confirmation unless blocked.</permissions>
<pick>
1. git fetch origin && git checkout -B main origin/main
2. Read CLAUDE.md. Run: grep -H -E "^(Status|Needs|Touches|Model|Chain):" docs/phases/*.md
3. Choose, in order: a phase the user named in this message; a PARTIAL phase; a phase CLAIMED more than 3h ago; otherwise the lowest-numbered TODO whose Needs are all DONE (a Needs phase missing from docs/phases/ is archived, so DONE) and whose Touches don't overlap any phase currently CLAIMED. If none is ready, report that and stop.
4. Claim it: set Status to "CLAIMED <UTC time>", commit "claim Pxx", git push origin HEAD:main. If the push is rejected: git fetch origin && git reset --hard origin/main, then go back to step 2.
5. If no other phase is CLAIMED, fix the small open items in docs/INBOX.md first. Turn big ones into new phase files.
6. Read only your phase file and the sections it lists.
</pick>
<work>
- Stay inside the phase scope and its Touches. No refactors outside it.
- Find code with grep or glob, then read line ranges. For a search that needs more than 2–3 greps, use the Explore subagent; no other subagents unless the phase says so. Don't re-read files you just edited. No long code or logs in chat.
- Check UI with text before images: console errors, overflow checks, `tools/imgdiff.py`. Never Read a single screenshot: tile each check round into one `tools/contact_sheet.py` sheet (crop to the changed region when you can) and Read only that, within the screenshot budget. "Unchanged" = imgdiff against `before` shots taken before your first edit.
- Start servers in the background and give long commands a timeout; a command that has run over 3 minutes is stuck: kill it and change approach.
- Reuse the project's config, strings, tokens and existing modules (docs/DESIGN.md, src/config.js, src/strings.js).
- Test with long Vietnamese names with full diacritics, a 360px-wide screen, and 6× CPU throttle for anything that renders.
- Keep this session's model; if the phase needs another, finish a coherent part, mark it PARTIAL and say so.
- Redirect long build/test output to a file and grep it.
- After a long dead-end, leave a one-line "tried X, failed because Y" in the phase Log.
</work>
<finish>
1. Build and test. Check every "Done when" item.
2. In the phase file: set Status to DONE, or PARTIAL with the exact remaining steps. Append to Log what changed and any gotchas.
3. Commit. Add [deploy] to the message only if the phase says Deploy: yes. Then:
   git pull --rebase origin main
   re-run the tests if upstream changed code
   git push origin HEAD:main
   If the environment blocks pushes to main: push the branch, open a PR, and put "CẦN MERGE TRƯỚC KHI CHẠY TIẾP" at the top of the report.
4. Chain: if the next ready phase says "Chain: ok", uses this session's model and effort, and your context is still light, claim it and continue. If only its effort differs, stop and put "gõ `/effort X` rồi gõ `tiếp`" in the report. Otherwise stop.
5. Report in Vietnamese, short:
   - Đã làm
   - Đã kiểm tra
   - Chưa thử trên máy thật
   - Cậu cần làm (numbered steps, if any)
   - Link (if any)
   - Last line, bold: **Tiếp theo: P# · tên · model · effort**, adding "(có thể chạy song song với P#)" when the neighbouring ready phase doesn't overlap.
</finish>
<stop>Keep going without asking while the next step doesn't need the user. Stop only for missing access or a secret, a test failure you can't explain, or a destructive action outside the repo. If the phase is too big, finish a coherent part, mark it PARTIAL with the exact remaining steps, push, and report.</stop>
```
