// HUD control layout (docs/spec/upgrade2.md §4). Pure: positions are control centres in % of the screen,
// stored per orientation in save.settings.layout. Sizes are fixed px. Used by input/touch.js and the layout editor.
export const GRID = 8;
export const IDS = ['move', 'swing', 'jump', 'skill', 'pause'];
export const SIZE = { swing: [120, 120], jump: [64, 64], skill: [58, 58], pause: [44, 44] };
// move zone is a rectangle relative to the screen: [w%, h%]
export const MOVE_ZONE = [46, 22];
export const orientationOf = (w, h) => (w > h ? 'landscape' : 'portrait');

const DEFAULTS = {
  portrait: { move: [25, 87], swing: [78, 87], jump: [88, 71], skill: [88, 60], pause: [92, 5] },
  landscape: { move: [20, 72], swing: [88, 74], jump: [76, 56], skill: [76, 36], pause: [95, 8] },
};
export const defaultLayout = (o = 'portrait') => JSON.parse(JSON.stringify(DEFAULTS[o] || DEFAULTS.portrait));

export function sanitize(raw, o = 'portrait') {
  const out = defaultLayout(o);
  if (raw && typeof raw === 'object') for (const id of IDS) {
    const p = raw[id];
    if (Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n))) out[id] = [Math.min(100, Math.max(0, p[0])), Math.min(100, Math.max(0, p[1]))];
  }
  return out;
}
export const getLayout = (settings, o) => sanitize(settings && settings.layout && settings.layout[o], o);
export function setLayout(settings, o, layout) { settings.layout = { ...(settings.layout || {}), [o]: sanitize(layout, o) }; }
export function resetLayout(settings, o) { if (settings.layout) { settings.layout = { ...settings.layout }; delete settings.layout[o]; } }

// Size in px of a control on a W×H screen.
export const sizeOf = (id, W, H) => (id === 'move' ? [Math.round(W * MOVE_ZONE[0] / 100), Math.round(H * MOVE_ZONE[1] / 100)] : SIZE[id]);
// Rectangle {x, y, w, h} in px from a centre in %.
export function rectOf(id, pos, W, H) {
  const [w, h] = sizeOf(id, W, H);
  return { x: W * pos[0] / 100 - w / 2, y: H * pos[1] / 100 - h / 2, w, h };
}
export const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// insets = {t, r, b, l} px (safe area + margin). Returns the % centre snapped to the 8 px grid and kept inside.
export function snapClamp(id, cxPct, cyPct, W, H, insets = { t: 8, r: 8, b: 8, l: 8 }) {
  const [w, h] = sizeOf(id, W, H);
  const snap = (v) => Math.round(v / GRID) * GRID;
  let x = snap(W * cxPct / 100 - w / 2), y = snap(H * cyPct / 100 - h / 2);
  const maxX = Math.floor((W - insets.r - w) / GRID) * GRID, minX = Math.ceil(insets.l / GRID) * GRID;
  const maxY = Math.floor((H - insets.b - h) / GRID) * GRID, minY = Math.ceil(insets.t / GRID) * GRID;
  x = Math.max(minX, Math.min(maxX, x)); y = Math.max(minY, Math.min(maxY, y));
  return [(x + w / 2) / W * 100, (y + h / 2) / H * 100];
}
export function overlapsAny(layout, id, W, H, ids = IDS) {
  const r = rectOf(id, layout[id], W, H);
  return ids.some((o) => o !== id && overlap(r, rectOf(o, layout[o], W, H)));
}
// Fit a whole layout (e.g. defaults on a tiny screen) into the safe area on the grid.
export function fitLayout(layout, W, H, insets) {
  const out = {};
  for (const id of IDS) out[id] = snapClamp(id, layout[id][0], layout[id][1], W, H, insets);
  return out;
}

// Damped spring for the slingshot release: x(t)/x0, one overshoot, settles (|x|<2 %) well under 350 ms.
export const SPRING = { omega: 46, zeta: 0.35, settle: 0.02 };
export function springAt(t, { omega, zeta } = SPRING) {
  if (t <= 0) return 1;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + zeta * omega / wd * Math.sin(wd * t));
}
export function settleTime(cfg = SPRING, dt = 0.001) {
  let last = 0;
  for (let t = 0; t < 2; t += dt) if (Math.abs(springAt(t, cfg)) > cfg.settle) last = t;
  return last + dt;
}
