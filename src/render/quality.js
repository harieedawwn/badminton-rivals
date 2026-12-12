// Quality governor (docs/spec/perf.md). Tiers L/M/H; measures median frame time every 2 s with hysteresis.
// Pure logic + a thin renderer hook, so it is unit-testable without WebGL.
export const TIERS = {
  L: { aa: false, dprMax: 1.5, scale: 0.75, particles: 0.5, fps: 60 },
  M: { aa: true,  dprMax: 1.5, scale: 1,    particles: 1,   fps: 60 },
  H: { aa: true,  dprMax: 2,   scale: 1,    particles: 1,   fps: 60 },
};
const ORDER = ['L', 'M', 'H'];
const WINDOW_S = 2, DOWN_MS = 20, DOWN_AFTER = 4, UP_MS = 12, UP_AFTER = 10;

export function guessTier(env = {}) {
  const gpu = (env.gpu || '').toLowerCase();
  const cores = env.cores ?? 4, mem = env.mem ?? 4;
  if (/mali-g[3-5]|adreno \(?[1-5]\d\d|powervr|swiftshader|llvmpipe|software/.test(gpu)) return 'L';
  if (cores <= 4 || mem <= 3) return 'L';
  if (cores >= 8 && mem >= 6 && /apple|adreno \(?[6-9]\d\d|nvidia|geforce|radeon|intel\(r\) (iris|arc)/.test(gpu)) return 'H';
  return 'M';
}

export function readEnv() {
  let gpu = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
  } catch { /* ignore */ }
  return { gpu, cores: navigator.hardwareConcurrency, mem: navigator.deviceMemory };
}

export function createQuality({ tier, onChange } = {}) {
  const q = {
    tier: tier || guessTier(readEnv()),
    scaleMul: 1,           // extra render-scale step-down applied before the tier drops
    batterySaver: false,
    pendingAA: null,       // antialias change must wait for between-rallies (renderer re-create)
    fpsCap: 60,
    locked: false,         // player picked a tier: governor may lower render scale only, never the tier
  };
  let samples = [], acc = 0, slow = 0, fast = 0;

  const cfg = () => (q.batterySaver ? TIERS.L : TIERS[q.tier]);
  q.settings = () => {
    const c = cfg();
    return { ...c, scale: c.scale * q.scaleMul, fps: q.batterySaver ? 30 : q.fpsCap, particles: c.particles };
  };
  q.pixelRatio = (dpr) => Math.max(0.5, Math.min(dpr, cfg().dprMax) * cfg().scale * q.scaleMul);

  const emit = () => onChange && onChange(q);
  function setTier(t) {
    if (t === q.tier) return;
    const wasAA = TIERS[q.tier].aa;
    q.tier = t; q.scaleMul = 1; q.fpsCap = 60;
    if (TIERS[t].aa !== wasAA) q.pendingAA = TIERS[t].aa;
    emit();
  }
  q.choose = (t) => { if (!TIERS[t]) return; q.locked = true; q.scaleMul = 1; q.fpsCap = 60; if (t === q.tier) { emit(); return; } setTier(t); };
  q.setBatterySaver = (on) => { q.batterySaver = !!on; q.pendingAA = cfg().aa; emit(); };
  q.applyPending = () => { const v = q.pendingAA; q.pendingAA = null; return v; };

  // Feed every frame's dt in ms. Returns true when settings changed.
  q.frame = (dtMs) => {
    samples.push(dtMs); acc += dtMs / 1000;
    if (acc < WINDOW_S) return false;
    samples.sort((a, b) => a - b);
    const med = samples[samples.length >> 1];
    samples = []; acc = 0;
    // a capped 30 fps run reads ~33 ms: judge against the cap, not 60
    const budgetScale = q.fpsCap === 30 || q.batterySaver ? 2 : 1;
    if (med > DOWN_MS * budgetScale) { slow += WINDOW_S; fast = 0; }
    else if (med < UP_MS * budgetScale) { fast += WINDOW_S; slow = 0; }
    else { slow = 0; fast = 0; }
    if (slow >= DOWN_AFTER) {
      slow = 0;
      if (q.scaleMul > 0.8) q.scaleMul = 0.75;               // render scale first
      else if (!q.locked && q.tier !== 'L') { setTier(ORDER[ORDER.indexOf(q.tier) - 1]); return true; }
      else if (q.fpsCap !== 30) q.fpsCap = 30;               // last resort on L (or locked tier)
      else return false;
      emit(); return true;
    }
    if (fast >= UP_AFTER) {
      fast = 0;
      if (q.fpsCap === 30) q.fpsCap = 60;
      else if (q.scaleMul < 1) q.scaleMul = 1;
      else if (!q.locked && q.tier !== 'H') { setTier(ORDER[ORDER.indexOf(q.tier) + 1]); return true; }
      else return false;
      emit(); return true;
    }
    return false;
  };
  return q;
}
