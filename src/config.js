// All gameplay + look tunables in one place. Units: metres, seconds, m/s.
// Court axis: X = width (left/right), Z = length (near player +Z, far/opponent -Z), Y = up.

export const COURT = {
  halfLen: 6.7,          // 13.4 m
  halfWidth: 3.05,       // 6.1 m (doubles)
  singlesHalfWidth: 2.59,
  shortService: 1.98,    // from net
  longServiceDoubles: 0.76, // from baseline
  netHeightPost: 1.55,
  netHeightCenter: 1.524,
};

// Camera: framing matched to gameplay_master_mockup_3d.png (near baseline ~74% down,
// court ~66% of width). Blueprint FOV 42–45° is HORIZONTAL; three.js fov is vertical,
// so stage.js derives vfov from the aspect. Pitch steeper than mockup (32° vs ~20°) so the
// far half stays readable on a phone.
export const CAMERA = {
  hFov: 44,
  height: 9.35,
  z: 14.35,
  pitchDeg: 32,
  // portrait column on wide screens
  maxAspect: 9 / 16,
  minAspect: 9 / 21,
};

export const CHAR = {
  height: 1.15,
  headR: 0.2,
  reach: 0.70,           // hit capsule radius around racket sweet point (upgrade2 §2)
  hitHalfH: 0.25,        // capsule half-height (vertical forgiveness)
  hitAirExtra: 0.15,     // extra half-height while airborne
  baseContactH: 1.05,    // racket centre height when standing, forehand
};

export const MOVE = {
  walk: 1.955,           // warm-up speed (1.7 × 1.15)
  run: 4.945,            // 4.3 × 1.15
  warmup: 0.15,          // s, only when starting from (near) standstill
  movingThreshold: 1.0,  // m/s: above this, direction changes are instant
  accel: 28,             // m/s² after warm-up
  brakeTime: 0.08,       // "ghìm chân" stop
  sprintDrain: 9,        // stamina/s at full deflection
};

export const JUMP = {
  v0: 3.1,               // tap
  holdAccel: 13,         // extra up-accel while held
  holdMax: 0.22,         // s
  gravity: 13,           // chibi jumps a bit snappier than real
  staminaCost: 12,
};

export const STAMINA = { max: 100, regen: 16, lowFrac: 0.25, smashCost: 8 };

export const SWING = {
  active: 0.20,          // s the racket can connect after release
  buffer: 0.12,          // s a release during lock-out is remembered and fires when the lock ends
  magnetMul: 1.3,        // shuttle within reach × this during the active window → assisted hit
  magnetQ: 0.85,         // power factor of an assisted hit
  magnetErr: 0.3,        // extra aim error (m) of an assisted hit
  whiffPenalty: 0.3,     // s locked after hitting air
  deadZone: 0.28,        // stick magnitude below this = Bỏ nhỏ / đỡ gọn
  stickRadiusPx: 46,     // short, sensitive right stick
};

export const SHUTTLE = {
  gravity: 9.8,
  drag: 0.2,             // k in a = -k|v|v  → terminal ≈ 7 m/s like a real feather shuttle
  visualScale: 2.4,      // real shuttle is ~3 px at this camera; scale for readability
  dt: 1 / 240,           // fixed integrator step (deterministic, online-safe)
};

// Shot recipes: elevation (deg), target depth into opponent half (m from net, min..max by stick power)
export const SHOTS = {
  drop:  { elev: 32, depth: [0.6, 1.6], speedCap: 22, label: 'Bỏ nhỏ' },
  clear: { elev: 50, depth: [4.0, 6.4], speedCap: 70, label: 'Phông cầu' },
  drive: { elev: 4,  depth: [3.5, 5.6], speedCap: 34, label: 'Tạt ngang' },
  smash: { elev: -12, depth: [2.8, 5.2], speed: [38, 52], label: 'Đập' },
  serveShort: { elev: 26, depth: [2.1, 2.6], speedCap: 18 },
  serveHigh:  { elev: 60, depth: [5.6, 6.3], speedCap: 70 },
};

export const RING = { maxR: 1.6, sweetR: 0.42, fullPowerAt: 0.45, weakAt: 1.2 };

export const MATCH = { winPoints: 11, serveDelay: 0.9, pointPause: 1.3 };

export const SLOWMO = {
  matchPoint: { scale: 0.25, dur: 1.1 },
  apexSmash: { scale: 0.3, dur: 0.22 },
  chantActivate: { scale: 0.35, dur: 1.2 },
};

// P03 controller / rally tunables
export const CONTROL = {
  leftDeadZone: 0.12,     // left stick magnitude below this = no input
  leftRadiusPx: 56,       // floating stick travel
  sprintAt: 0.85,         // deflection above this = sprint
  runFrac: 0.82,          // non-sprint top speed = run × this
  lowStaminaMul: 0.7,     // run speed × this at 0 stamina
  squeakBrakeSpeed: 2.5,  // brake squeak above this speed
  squeakFlipDeg: 100,     // direction flip > this at speed = short squeak
  upConeDeg: 60,          // right stick within ±60° of up = Phông cầu
  aimX: 2.3,              // sideways aim at full deflection (m)
  smashMinH: 1.45, smashMinPull: 0.7,
  saveBelow: 0.35,        // contact under this = Cứu cầu
  serveMaxH: 1.15,        // underhand serve limit
  forwardOffset: 0.32,    // hit sphere centre ahead of the feet (towards the net)
  sideOffset: 0.38,       // hit sphere centre sideways at full stick x
  ghostUses: 3,           // ghost labels fade after this many uses
};

export const RALLY = {
  serveX: 0.55,           // server / receiver x offset from centre
  serveZ: 3.0,            // server distance from net
  recvZ: 4.0,
  baseZ: 3.7,             // bot home depth
  feedDelay: 0.8,
  bounds: { xPad: 0.6, zBack: 1.2, zNet: 0.25 },
};

export const BOT_AI = {
  homeX: 0, aimMargin: 0.35, // keep aim inside the lines by this much
  jumpSmashH: 1.35,          // jump when intercept is above this
};

export const BOT = {
  levels: {
    'Dễ':        { react: 0.38, speed: 0.72, error: 0.9, smashRate: 0.1 },
    'Trung bình':{ react: 0.26, speed: 0.85, error: 0.55, smashRate: 0.25 },
    'Khó':       { react: 0.16, speed: 0.95, error: 0.32, smashRate: 0.4 },
    'Cao thủ':   { react: 0.09, speed: 1.05, error: 0.16, smashRate: 0.55 },
  },
};

export const SKILL_WIND = { staminaCost: 30, cooldown: 8, afterApexGravityMul: 2.0 };

// P06 skills (docs/spec/skills.md). cost.stamina is absolute, cost.staminaFrac is × STAMINA.max.
export const COURT_HALF_LEN = 6.7;     // base half length; Void shrinks COURT.halfLen for a while
export const SKILLS = {
  wind:    { cost: { stamina: 30 }, cooldown: 8, afterApexGravityMul: 2.0, clearPower: 1, drivePower: 0.9 },
  robot:   { cost: {}, cooldown: 30, duration: 9, level: 'Trung bình', smashRateMul: 0.4, tint: '#eef1f4' },
  flash:   { cost: { stamina: 25 }, cooldown: 12, minH: 0.3, maxH: 2.2, speedMul: 1.15, recover: 0.3 },
  giant:   { cost: { stamina: 30 }, cooldown: 18, duration: 7, racketScale: 2.4, reach: 1.9 },
  endless: { cost: {}, cooldown: 22, duration: 7.5, runSpeed: 1.15, power: 1.12 },
  fire:    { cost: { staminaFrac: 0.68 }, cooldown: 20, tell: 0.5, speedMul: 1.6 },
  mirage:  { cost: { stamina: 40 }, cooldown: 18, duration: 6, apexSlow: 0.25, dropDepth: 0.75, clearDepth: 6.2, clearElev: 14, clearCap: 40 },
  chant:   { cost: { stamina: 60 }, cooldown: 25, read: 0.15, window: 0.5, minDefl: 0.6, coneDeg: 35, freeze: 1.75, flatZ: 0.02,
             botPass: { 'Dễ': 0.35, 'Trung bình': 0.55, 'Khó': 0.75, 'Cao thủ': 0.9 } },
  void:    { meterMax: 100, perSmash: 4, smashSpeed: 30, perPoint: 8, duration: 9, halfLen: 3.05, morph: 0.6, gravityMul: 1.6, scale: 1.45, reach: 1.45, runSpeed: 1.2 },
  bot: { thinkEvery: 1, useChance: 0.35 },
};

// Progression (docs/spec/game.md). Costs/earnings live here.
export const PROGRESS = {
  earn: { win: 60, loss: 20, perPoint: 2, botMul: { 'Dễ': 0.5, 'Trung bình': 1, 'Khó': 1, 'Cao thủ': 1.5 } },
  statMax: 10, statBase: 40, statGrowth: 1.35,
  lookCost: [0, 150, 200, 250, 300, 400],
  skillCost: { normal: 250, rare: 600, master: 1400, legendary: 3500 },
  nameMin: 2, nameMax: 16,
};

// P04 practice + audio
export const PRACTICE = {
  restartAfter: 0.25,     // s the landed shuttle rests before the next feed is set up
  botModes: ['still', 'chase', 'lob'],   // Đứng yên / Di chuyển đỡ cầu / Bắn cầu bổng tập đập
  chaseLevel: 'Dễ',
};

export const AUDIO = {
  stepEvery: 0.165,       // s between footsteps at full run
  squeakEvery: 0.35,      // s minimum between squeaks
  rateVar: 0.03,          // playbackRate ± this
  levelVarDb: 1.5,        // random level spread (applied as 0 … −2×this so gain never exceeds the baked level)
  farGain: 0.45, farLowpass: 4000, nearLowpass: 16000, panWidth: 3, farZ: 6.7,
  forceSoft: 0.3, forceMed: 0.75, forceSpeedMax: 52,
};
