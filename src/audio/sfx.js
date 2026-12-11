// SFX engine over the baked files in public/sfx (docs/spec/audio.md). The mix level is baked in:
// every voice plays at gain ≤ 1 × master; only far-side treatment and a small level spread lower it.
import { AUDIO } from '../config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createSfx({ base = 'sfx/', AudioContextCtor, fetchFn, volume = 1, rand = Math.random } = {}) {
  const Ctor = AudioContextCtor || (typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null);
  const doFetch = fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
  let ctx = null, master = null, index = null, loading = null, vol = volume, muted = false;
  const buffers = new Map();    // id → AudioBuffer[]
  const cursor = new Map();     // id → last variant index (round-robin, never the same twice)
  const stats = { plays: 0, maxGain: 0 };

  function ensureCtx() {
    if (ctx || !Ctor) return ctx;
    ctx = new Ctor();
    master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
    return ctx;
  }

  // Must run inside a user gesture (first pointerdown).
  function unlock() {
    if (typeof navigator !== 'undefined' && navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch { /* unsupported */ } }
    if (!ensureCtx()) return Promise.resolve(false);
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return load().then(() => true);
  }

  function load() {
    if (loading) return loading;
    if (!doFetch || !ensureCtx()) return (loading = Promise.resolve());
    loading = doFetch(`${base}index.json`).then((r) => r.json()).then(async (idx) => {
      index = idx;
      const jobs = [];
      for (const [id, meta] of Object.entries(idx)) {
        const n = typeof meta.variants === 'number' ? meta.variants : (meta.variants || []).length || 1;
        buffers.set(id, new Array(n));
        for (let v = 0; v < n; v++) {
          jobs.push(doFetch(`${base}${id}-${v + 1}.mp3`).then((r) => r.arrayBuffer()).then((ab) => ctx.decodeAudioData(ab))
            .then((buf) => { buffers.get(id)[v] = buf; }).catch(() => { /* a missing file only silences that variant */ }));
        }
      }
      await Promise.all(jobs);
    }).catch(() => { /* audio is optional: the game runs silent */ });
    return loading;
  }

  function pick(id) {
    const list = buffers.get(id);
    if (!list) return null;
    const ok = list.map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
    if (!ok.length) return null;
    let i = ok[Math.floor(rand() * ok.length)];
    if (ok.length > 1 && i === cursor.get(id)) i = ok[(ok.indexOf(i) + 1) % ok.length];
    cursor.set(id, i);
    return { buf: list[i], i };
  }

  // opts: {x, z, force (0–1, only picks hit_*), gain (≤1), alignPeak: start so the loudest moment is now}
  function play(id, opts = {}) {
    if (muted || !ctx) return false;
    const got = pick(id);
    if (!got) return false;
    const z = opts.z ?? 6.7, x = opts.x ?? 0;
    const far = z < 0 ? clamp(-z / AUDIO.farZ, 0, 1) : 0;
    const db = -rand() * 2 * AUDIO.levelVarDb;                   // 0 … −3 dB: never above the baked level
    let g = clamp(opts.gain ?? 1, 0, 1) * Math.pow(10, db / 20) * (1 - far * (1 - AUDIO.farGain));
    g = Math.min(1, g);
    const src = ctx.createBufferSource(); src.buffer = got.buf;
    src.playbackRate.value = 1 + (rand() * 2 - 1) * AUDIO.rateVar;
    const gn = ctx.createGain(); gn.gain.value = g;
    let node = src; node.connect(gn); node = gn;
    if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = clamp(x / AUDIO.panWidth, -1, 1); node.connect(pn); node = pn; }
    if (far > 0 && ctx.createBiquadFilter) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = AUDIO.nearLowpass + (AUDIO.farLowpass - AUDIO.nearLowpass) * far;
      node.connect(lp); node = lp;
    }
    node.connect(master);
    const peak = opts.alignPeak ? Math.min(index?.[id]?.peak || 0, Math.max(0, got.buf.duration - 0.02)) : 0;
    src.start(0, peak);
    stats.plays++; stats.maxGain = Math.max(stats.maxGain, g);
    return true;
  }

  return {
    unlock, load, play,
    setVolume(v) { vol = clamp(v, 0, 1); if (master) master.gain.value = muted ? 0 : vol; },
    // Tab hidden / paused: silence without dropping the context state.
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : vol; if (ctx && m && ctx.suspend) ctx.suspend(); else if (ctx && !m && ctx.resume) ctx.resume(); },
    get volume() { return vol; },
    get ready() { return buffers.size > 0; },
    stats,
  };
}

// Mute while the tab is hidden; unlock on the first pointerdown. Call once from main.
export function bindSfxLifecycle(sfx, doc = document) {
  doc.addEventListener('pointerdown', () => sfx.unlock(), { once: true, capture: true });
  doc.addEventListener('visibilitychange', () => sfx.setMuted(doc.hidden));
}
