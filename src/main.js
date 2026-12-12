import { createStage } from './render/stage.js';
import { createArena } from './render/arena.js';
import { createQuality, TIERS } from './render/quality.js';
import { S, T } from './strings.js';
import { createGame } from './game/index.js';
import './meta/plugins.js';
import { createProgress } from './meta/progress.js';
import { createScreens } from './ui/screens/index.js';
import { matchOptions, setMatchOptions } from './modes/matchOptions.js';
import { createPracticeController } from './modes/practice.js';
import { createPracticePanel } from './ui/practicePanel.js';
import { createSfx, bindSfxLifecycle } from './audio/sfx.js';
import { createRng } from './game/rng.js';
import { startViewer } from './render/characters/viewer.js';

document.title = S.title;
const container = document.getElementById('stage');
const params = new URLSearchParams(location.search);

const quality = createQuality({ tier: params.get('tier') || undefined });
const dpr = window.devicePixelRatio || 1;
const stage = createStage(container, { antialias: TIERS[quality.tier].aa, pixelRatio: quality.pixelRatio(dpr) });
if (params.get('viewer')) import('./render/characters/viewer.js').then((m) => m.startViewer(stage, updaters, params));
else stage.arena = createArena(stage.scene, stage.renderer);   // P06 Void hides it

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
const sfx = createSfx({ base: `${import.meta.env.BASE_URL}sfx/` });
bindSfxLifecycle(sfx);
let game = null, lastPhase = '', controller = null, panel = null;
// Đấu Bot: the setup sheet's values go through the shared matchOptions (defaults 11 / Trung bình / skills on).
function startMatch(o = {}) {
  setMatchOptions({ level: o.level, points: o.points, skills: o.noSkill === undefined ? undefined : !o.noSkill });
  launch(null);
}
function startPractice() { launch(createPracticeController({ botMode: 'still', rng: createRng((Number(params.get('seed')) || Date.now() & 0xffff) + 5) })); }
function launch(ctl) {
  screens.hide();
  if (panel) panel.dispose();
  controller = ctl;
  if (game && game.dispose) game.dispose();
  const eff = progress.getEffective();
  game = createGame({
    stage, ui: document.getElementById('ui'), level: matchOptions.level, winPoints: matchOptions.points, noSkill: !matchOptions.skills,
    skill: params.get('skill') || eff.skill, botSkill: params.has('botSkill') ? (params.get('botSkill') || null) : undefined,
    particles: TIERS[quality.tier].particles,
    seed: Number(params.get('seed')) || undefined, sfx, controller: ctl,
    fast: Math.max(1, Math.min(8, Number(params.get('fast')) || 1)),
  });
  if (ctl && params.get('skill')) ctl.opts.skill = params.get('skill');
  const owned = eff.skills.map((id) => ({ id, name: T.skillNames[id] }));
  panel = ctl ? createPracticePanel(document.getElementById('ui'), ctl, { skills: owned, onTap: () => sfx.play('ui_tap') }) : null;
  if (window.__rivals) Object.assign(window.__rivals, { game, input: game.input, controller, panel });
}
const screens = createScreens({ ui: document.getElementById('ui'), progress, actions: { bot: startMatch, practice: startPractice } });
const direct = ['bot', 'points', 'seed', 'fast', 'mode'].some((k) => params.has(k));
if (!viewer) {
  if (params.get('mode') === 'practice') startPractice();
  else if (direct) startMatch({ level: params.get('bot') || S.bot.easy, points: params.get('points') === '21' ? 21 : 11, noSkill: params.has('noskill') });
  else screens.start();
}
updaters.push((dt) => {
  if (!game) return;
  game.update(dt);
  const ph = game.rally.state.phase;
  if (ph !== lastPhase && ph === 'point') betweenRallies();
  lastPhase = ph;
});

window.__rivals = { game, sfx, controller, panel, input: game?.input, progress, screens, stage, quality, updaters, betweenRallies, calls: () => stage.renderer.info.render.calls, tris: () => stage.renderer.info.render.triangles };
