import { createStage } from './render/stage.js';
import { createArena } from './render/arena.js';
import { createQuality, TIERS } from './render/quality.js';
import { S } from './strings.js';
import { createGame } from './game/index.js';
import { BOT } from './config.js';
import './meta/plugins.js';
import { createProgress } from './meta/progress.js';
import { createScreens } from './ui/screens/index.js';
import { startViewer } from './render/characters/viewer.js';

document.title = S.title;
const container = document.getElementById('stage');
const params = new URLSearchParams(location.search);

const quality = createQuality({ tier: params.get('tier') || undefined });
const dpr = window.devicePixelRatio || 1;
const stage = createStage(container, { antialias: TIERS[quality.tier].aa, pixelRatio: quality.pixelRatio(dpr) });
if (params.get('viewer')) import('./render/characters/viewer.js').then((m) => m.startViewer(stage, updaters, params));
else createArena(stage.scene, stage.renderer);

const STEP = 1 / 60;
const updaters = [];            // fixed-step logic hooks (added by later phases)
let acc = 0, last = performance.now(), lastRender = 0, hidden = document.hidden;

function applyQuality() {
  stage.setPixelRatio(quality.pixelRatio(dpr));
}
const origFrame = quality.frame;
quality.frame = (ms) => { const ch = origFrame(ms); if (ch) applyQuality(); return ch; };

// Between rallies later phases call this; for now apply pending AA changes immediately.
function betweenRallies() {
  const aa = quality.applyPending();
  if (aa !== null) { stage.recreate(aa); applyQuality(); }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) { last = now; return; }                       // paused: no render while tab hidden
  const dtMs = now - last; last = now;
  const cap = quality.settings().fps;
  if (cap < 60 && now - lastRender < 1000 / cap - 2) return; // 30 fps cap
  lastRender = now;
  acc += Math.min(dtMs, 100) / 1000;
  while (acc >= STEP) { for (const u of updaters) u(STEP); acc -= STEP; }
  stage.renderer.info.reset();
  stage.renderer.render(stage.scene, stage.camera);
  quality.frame(dtMs);
}
document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = performance.now(); });
requestAnimationFrame(frame);

// Menu (P05) → Đấu Bot. Test/quick URLs (?bot= ?points= ?seed= ?fast=) skip the menu and start a match directly.
// ?fast=N is a test-only speed-up.
const viewer = params.has('viewer');                        // P02 character viewer (?viewer=1)
if (viewer) startViewer(stage, updaters, params);
const progress = createProgress();
let game = null, lastPhase = '';
function startMatch({ level = S.bot.easy, points = 11, noSkill = false } = {}) {
  screens.hide();
  game = createGame({
    stage, ui: document.getElementById('ui'), level: BOT.levels[level] ? level : S.bot.easy, winPoints: points === 21 ? 21 : 11, noSkill,
    seed: Number(params.get('seed')) || undefined,
    fast: Math.max(1, Math.min(8, Number(params.get('fast')) || 1)),
  });
  if (window.__rivals) { window.__rivals.game = game; window.__rivals.input = game.input; }
}
const screens = createScreens({ ui: document.getElementById('ui'), progress, actions: { bot: startMatch, practice: () => startMatch() } });
const direct = ['bot', 'points', 'seed', 'fast'].some((k) => params.has(k));
if (!viewer) { if (direct) startMatch({ level: params.get('bot') || S.bot.easy, points: params.get('points') === '21' ? 21 : 11 }); else screens.start(); }
updaters.push((dt) => {
  if (!game) return;
  game.update(dt);
  const ph = game.rally.state.phase;
  if (ph !== lastPhase && ph === 'point') betweenRallies();
  lastPhase = ph;
});

window.__rivals = { game, input: game?.input, progress, screens, stage, quality, updaters, betweenRallies, calls: () => stage.renderer.info.render.calls, tris: () => stage.renderer.info.render.triangles };
