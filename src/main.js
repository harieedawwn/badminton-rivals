import { createStage } from './render/stage.js';
import { createArena } from './render/arena.js';
import { createQuality, TIERS } from './render/quality.js';
import { S, T } from './strings.js';
import { createGame } from './game/index.js';
import './meta/plugins.js';
import { setAnimStyle } from './render/characters/animate.js';
import { createProgress } from './meta/progress.js';
import { createScreens } from './ui/screens/index.js';
import { matchOptions, setMatchOptions } from './modes/matchOptions.js';
import { createPracticeController } from './modes/practice.js';
import { createPracticePanel } from './ui/practicePanel.js';
import { createSfx, bindSfxLifecycle } from './audio/sfx.js';
import { createRng } from './game/rng.js';
import { startViewer } from './render/characters/viewer.js';
import { createLobby } from './net/lobby.js';
import { createBot } from './game/bot.js';
import { MATCH } from './config.js';

document.title = S.title;
const container = document.getElementById('stage');
const params = new URLSearchParams(location.search);

const progress = createProgress();
const savedGfx = progress.raw.settings.gfx;
const quality = createQuality({ tier: params.get('tier') || (TIERS[savedGfx] ? savedGfx : undefined) });
if (TIERS[savedGfx] && !params.get('tier')) quality.locked = true;
if (progress.raw.settings.saver) quality.batterySaver = true;
const dpr = window.devicePixelRatio || 1;
const stage = createStage(container, { antialias: TIERS[quality.tier].aa, pixelRatio: quality.pixelRatio(dpr) });
if (params.get('viewer')) import('./render/characters/viewer.js').then((m) => m.startViewer(stage, updaters, params));
else stage.arena = createArena(stage.scene, stage.renderer);   // P06 Void hides it

const STEP = 1 / 60;
const updaters = [];            // fixed-step logic hooks (added by later phases)
let acc = 0, last = performance.now(), lastRender = 0, hidden = document.hidden;

function applyQuality() {
  stage.setPixelRatio(quality.pixelRatio(dpr));
  console.log(`[gfx] tier=${quality.tier} dpr=${quality.pixelRatio(dpr).toFixed(2)} locked=${quality.locked}`);
}
const origFrame = quality.frame;
const onChosen = () => { betweenRallies(); applyQuality(); };
quality.choose0 = quality.choose;
quality.choose = (t) => { quality.choose0(t); onChosen(); };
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
setAnimStyle(progress.raw.settings.animStyle);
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
// Đấu Online (P07). ?net=bridge&role=host|guest&lag=ms&netbot=<level> is the two-context test path.
const uiRoot = document.getElementById('ui');
let banner = null;
function say(text) {
  if (!banner) { banner = document.createElement('div'); banner.style.cssText = 'position:absolute;left:50%;top:18%;transform:translateX(-50%);max-width:88%;padding:10px 16px;border-radius:14px;background:rgba(255,255,255,.94);color:#1f2b4a;font:700 16px system-ui,sans-serif;text-align:center;box-shadow:0 4px 14px rgba(20,40,60,.18);pointer-events:none;z-index:5;overflow-wrap:anywhere'; }
  banner.textContent = text || ''; if (text) uiRoot.appendChild(banner); else banner.remove();
}
const lobby = createLobby({
  getMode: () => (progress.raw.settings.net === 'relay' ? 'relay' : 'p2p'),
  getMe: () => { const e = progress.getEffective(); return { name: progress.raw.name || S.hud.you, skill: e.skill }; },
  lag: Number(params.get('lag')) || 0,
  autoBot: params.get('netbot') ? createBot(0, params.get('netbot'), createRng(Number(params.get('seed')) || 9)) : null,
  onStart(cfg, session) {
    lobby.setStatus((k) => say(k === 'reconnecting' ? S.online.reconnecting : ''));
    launchOnline(cfg, session);
  },
  onEnd(why, info) {
    const playing = game && game.net;
    if (playing && !info.over && info.score[0] > 0) progress.award({ won: false, pointsWon: info.score[0], level: S.bot.medium });
    if (why === 'quit') { say(''); toMenu(); return; }
    if (why === 'left' && info.over) return;                // result already on screen; `Về sảnh` leaves
    say(why === 'left' ? S.online.left : why === 'version' ? S.online.version : why === 'full' ? S.online.full : S.online.netError);
    if (playing) setTimeout(() => { say(''); toMenu(); }, 2500);
  },
});
function toMenu() {
  if (game && game.dispose) game.dispose();
  game = null; if (window.__rivals) window.__rivals.game = null;
  screens.go('menu');
}
function launchOnline(cfg, session) {
  screens.hide();
  if (panel) { panel.dispose(); panel = null; }
  if (game && game.dispose) game.dispose();
  controller = null;
  game = createGame({
    stage, ui: uiRoot, winPoints: cfg.points, noSkill: cfg.noSkill, skill: cfg.mySkill, seed: cfg.seed, sfx, net: cfg.net,
    names: [S.hud.you, cfg.oppName || S.hud.bot], firstServer: cfg.firstServer, particles: TIERS[quality.tier].particles,
  });
  game.net = session;
  let paid = false;
  const rb = game.hud.el.querySelector('.result button'); if (rb) rb.textContent = S.match.lobby;
  const upd = game.update;
  game.update = (dt) => {
    upd(dt);
    const sc = game.rally.state.score;
    if (sc.over && !paid) { paid = true; progress.award({ won: sc.winner === 0, pointsWon: sc.score[0], level: S.bot.medium }); }
  };
  if (window.__rivals) Object.assign(window.__rivals, { game, input: game.input, controller: null, panel: null, net: session });
}
const screens = createScreens({ ui: uiRoot, progress, actions: { bot: startMatch, practice: startPractice, online: () => screens.go('online'), lobby, quality } });
const direct = ['bot', 'points', 'seed', 'fast', 'mode'].some((k) => params.has(k));
if (!viewer) {
  if (params.get('net') === 'bridge') {
    const pts = Number(params.get('points')) || MATCH.winPoints;
    lobby.bridge(params.get('role') === 'host', { noSkill: params.has('noskill'), points: pts });
  } else if (params.get('mode') === 'practice') startPractice();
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

window.__rivals = { game, sfx, lobby, controller, panel, input: game?.input, progress, screens, stage, quality, updaters, betweenRallies, calls: () => stage.renderer.info.render.calls, tris: () => stage.renderer.info.render.triangles };

// Mobile: fullscreen + portrait lock on the first tap that starts a mode (Android/Chrome); re-request after background.
// iPhone has no fullscreen API → keep the layout, landscape shows "Xoay dọc để chơi".
const wantFs = () => progress.raw.settings.fullscreen !== false && /Android/i.test(navigator.userAgent) && !params.has('nofs');
let fsArmed = false;
async function goFullscreen() {
  if (!wantFs()) return;
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* denied */ }
  try { await screen.orientation.lock('portrait'); } catch { /* unsupported */ }
}
uiRoot.addEventListener('pointerup', (e) => { if (e.target.closest('.tile,.btn')) { fsArmed = true; goFullscreen(); } }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && fsArmed) goFullscreen(); });
const rot = document.createElement('div');
rot.id = 'rotate'; rot.textContent = S.rotate;
document.body.appendChild(rot);
