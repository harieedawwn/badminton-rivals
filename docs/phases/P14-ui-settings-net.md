Status: DONE
Needs: P11
Touches: src/ui/**, src/render/quality.js, src/net/**, src/main.js, index.html, public/icons/**, worker/**, src/strings.js
Model: Sonnet 5.5 · medium — screens from a clear spec
Chain: no
Deploy: yes · Screenshots: ≤4, viewed as 1 contact sheet
Read: docs/spec/upgrade2.md §6, docs/DESIGN.md (UI); skills: art-direction, web-ui-multidevice
## Do
Game-like menu/HUD with soft colour SVG icon set, `Đồ họa` Thấp/Trung bình/Cao, online `Chung mạng` / `Khác mạng`, Android fullscreen + portrait lock (upgrade2.md §6). Deploy the relay if `CLOUDFLARE_API_TOKEN` is set in the environment; otherwise leave `Khác mạng` visibly disabled with the reason.
## Done when
- [x] contact sheet: menu, settings, HUD in a rally (390×844)
- [x] slop_scan / overflow checks clean at 360px
- [x] `Thấp/Trung bình/Cao` change renderer settings (log tier + DPR), choice persists
- [x] online e2e passes in both modes — p2p/bridge passes; relay mode skipped: no CLOUDFLARE_API_TOKEN, `Khác mạng` disabled with reason
## Log
- Icon set (20, 2-tone) in src/ui/icons.js; menu = tiles, settings gains `Đồ họa` (L/M/H, `quality.choose` locks tier; governor only lowers render scale/fps), `Kết nối`, `Toàn màn hình`; `Tiết kiệm pin` now wired to quality.
- Net: hostRoom/joinRoom(code, mode); relay mode = relay only (worker now sends `_ready`); p2p keeps relay fallback if RELAY_URL set. Guest uses own saved mode (host's-choice-shown-to-guest not done: needs a hello field) .
- Fullscreen+portrait lock on first tap (Android only), `#rotate` overlay in landscape on touch devices. Not tested on a real phone.
- Gotcha: playwright reuses a running `vite preview`, so rebuild before e2e after CSS edits. Menu buttons are now `.tile` (e2e selectors updated). public/icons/ not needed (inline SVG).
- Remaining for relay: `cd worker && npx wrangler deploy`, put URL in src/net/config.js RELAY_URL.
