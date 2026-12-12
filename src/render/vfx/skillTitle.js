// Skill-name title (upgrade2.md §5): DOM overlay, transform/opacity only, one at a time.
// Slam-in 1.4 → 1 with overshoot (0–150 ms), hold 0.6 s, fade up. Legendary adds a screen-wide streak.
import { T } from '../../strings.js';

const TIER = { normal: '#2bb3c9', rare: '#4a86c9', master: '#8b5cf6', legendary: '#f2b632' };
const CSS = `
.sktitle{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;z-index:6;opacity:0;will-change:transform,opacity;
  font-family:'Be Vietnam Pro',system-ui,sans-serif;font-weight:800;font-size:clamp(26px,9vw,44px);line-height:1.15;color:#fff;padding:0 12px;
  text-shadow:0 2px 0 rgba(0,0,0,.18)}
.sktitle .streak{position:absolute;left:-10%;right:-10%;top:50%;height:6px;margin-top:-3px;border-radius:3px;opacity:0;transform:scaleX(0);will-change:transform,opacity}
.sktitle.on{animation:sktitle 1.1s cubic-bezier(.2,.8,.3,1) forwards}
.sktitle.on .streak{animation:skstreak .5s ease-out forwards}
@keyframes sktitle{
 0%{opacity:0;transform:scale(1.4) translateY(0)}
 14%{opacity:1;transform:scale(.96) translateY(0)}
 22%{opacity:1;transform:scale(1) translateY(0)}
 78%{opacity:1;transform:scale(1) translateY(0)}
 100%{opacity:0;transform:scale(1) translateY(-28px)}}
@keyframes skstreak{0%{opacity:.9;transform:scaleX(0)}60%{opacity:.9;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1)}}`;

export function createSkillTitle(ui) {
  if (typeof document === 'undefined' || !ui) return { show() {}, dispose() {} };
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'sktitle';
  const txt = document.createElement('span'), streak = document.createElement('i'); streak.className = 'streak';
  el.append(streak, txt); ui.appendChild(el);
  return {
    show(id, tier) {
      const c = TIER[tier] || TIER.normal;
      txt.textContent = T.skillNames[id] || id;
      el.style.textShadow = `0 2px 0 rgba(0,0,0,.18),0 0 18px ${c},0 0 34px ${c}`;
      streak.style.background = tier === 'legendary' ? `linear-gradient(90deg,transparent,${c},transparent)` : 'none';
      streak.style.display = tier === 'legendary' ? 'block' : 'none';
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');   // restart: only one at a time
    },
    dispose() { el.remove(); st.remove(); },
  };
}
