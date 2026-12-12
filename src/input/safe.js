// Safe-area insets in px (env(safe-area-inset-*) + a small margin), for HUD layout clamping.
export function safeInsets(margin = 8) {
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(p);
  const c = getComputedStyle(p), n = (v) => parseFloat(v) || 0;
  const r = { t: n(c.paddingTop) + margin, r: n(c.paddingRight) + margin, b: n(c.paddingBottom) + margin, l: n(c.paddingLeft) + margin };
  p.remove();
  return r;
}
