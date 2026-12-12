Status: CLAIMED 2026-12-12T06:26Z
Needs: P11
Touches: src/ui/**, src/render/quality.js, src/net/**, src/main.js, index.html, public/icons/**, worker/**, src/strings.js
Model: Sonnet 5.5 · medium — screens from a clear spec
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §6, docs/DESIGN.md (UI); skills: art-direction, web-ui-multidevice
## Do
Game-like menu/HUD with soft colour SVG icon set, `Đồ họa` Thấp/Trung bình/Cao, online `Chung mạng` / `Khác mạng`, Android fullscreen + portrait lock (upgrade2.md §6). Deploy the relay if `CLOUDFLARE_API_TOKEN` is set in the environment; otherwise leave `Khác mạng` visibly disabled with the reason.
## Done when
- [ ] contact sheet: menu, settings, HUD in a rally (390×844)
- [ ] slop_scan / overflow checks clean at 360px
- [ ] `Thấp/Trung bình/Cao` change renderer settings (log tier + DPR), choice persists
- [ ] online e2e passes in both modes (relay mode against `wrangler dev` or skipped with reason if no token)
## Log
