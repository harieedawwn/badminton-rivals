# Claude Code cloud environment (one-time setup by the owner)

Environment name: `badminton-rivals` · Network access: **Trusted / default** (npm, GitHub, PyPI, apt are enough; tests never call peerjs.com).
Environment variables: none needed (`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` is in `.claude/settings.json`; Playwright uses the preinstalled `$CHROME_PATH`).

Setup script (paste as is; finishes in < 1 min so it gets snapshotted):
```bash
#!/bin/bash
pip install --break-system-packages -q numpy scipy || true
command -v ffmpeg >/dev/null || { apt-get update -qq && apt-get install -y -qq ffmpeg; } || true
npm config set fund false && npm config set audit false
```
`npm ci` runs automatically at session start via the SessionStart hook (only when `node_modules` is missing).
numpy/scipy/ffmpeg are only needed to regenerate sounds (`tools/sfx_badminton.py`); the game itself needs Node only.
