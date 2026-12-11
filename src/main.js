import { createStage } from './render/stage.js';
import { createArena } from './render/arena.js';
import { createQuality, TIERS } from './render/quality.js';
import { S } from './strings.js';
import { createGame } from './game/index.js';
import { BOT } from './config.js';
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

// Đấu Bot quick match until the menus (P04/P05) exist. ?bot=Khó&points=21; ?fast=N is a test-only speed-up.
const level = BOT.levels[params.get('bot')] ? params.get('bot') : S.bot.easy;
const viewer = params.has('viewer');                        // P02 character viewer (?viewer=1)
if (viewer) startViewer(stage, updaters, params);
const game = viewer ? null : createGame({
  stage, ui: document.getElementById('ui'), level,
  winPoints: params.get('points') === '21' ? 21 : 11,
  seed: Number(params.get('seed')) || undefined,
  fast: Math.max(1, Math.min(8, Number(params.get('fast')) || 1)),
});
let lastPhase = '';
if (game) updaters.push((dt) => {
  game.update(dt);
  const ph = game.rally.state.phase;
  if (ph !== lastPhase && ph === 'point') betweenRallies();
  lastPhase = ph;
});

window.__rivals = { game, input: game?.input, stage, quality, updaters, betweenRallies, calls: () => stage.renderer.info.render.calls, tris: () => stage.renderer.info.render.triangles };
