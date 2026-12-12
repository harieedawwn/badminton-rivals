// One shared inline SVG icon set: 24 px grid, 2-tone soft colour fills, rounded strokes. No emoji.
// `lock` is the single lock used by locked skills, looks and `Ghép trận`.
const INK = '#1f2b4a', TEAL = '#2bb3c9', TEAL_L = '#bfeaf1', ORG = '#f08a2c', ORG_L = '#ffd9b0', YEL = '#f5c93a', RED = '#e8574f', GRN = '#43b581';
const svg = (p, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const make = (p, base = '') => (cls) => svg(p, `${base} ${cls || ''}`.trim());

export const lock = make(`<rect x="5" y="11" width="14" height="10" rx="3" fill="${ORG}"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="${INK}"/><circle cx="12" cy="16" r="1.4" fill="${INK}" stroke="none"/>`, 'lock');
export const gear = make(`<circle cx="12" cy="12" r="8" fill="${TEAL_L}"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3" fill="${TEAL}"/>`);
export const back = make(`<path d="M15 5l-7 7 7 7" stroke-width="2.4"/>`);
export const coin = make(`<circle cx="12" cy="12" r="9" fill="${YEL}" stroke="#c2561c"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" stroke="#c2561c"/>`, 'coin');
export const online = make(`<circle cx="12" cy="12" r="9" fill="${TEAL_L}"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="${TEAL}"/>`);
export const bot = make(`<rect x="5" y="8" width="14" height="11" rx="4" fill="${TEAL_L}"/><path d="M12 8V5"/><circle cx="12" cy="4.2" r="1.4" fill="${ORG}"/><circle cx="9.5" cy="13" r="1.5" fill="${INK}" stroke="none"/><circle cx="14.5" cy="13" r="1.5" fill="${INK}" stroke="none"/><path d="M9.5 16.5h5" stroke="${TEAL}"/>`);
export const practice = make(`<circle cx="12" cy="12" r="9" fill="${ORG_L}"/><circle cx="12" cy="12" r="5.2" fill="#fff"/><circle cx="12" cy="12" r="1.8" fill="${RED}" stroke="none"/><path d="M12 12l6-6" stroke="${ORG}"/>`);
export const upgrade = make(`<path d="M12 3l7 8h-4v9H9v-9H5z" fill="${GRN}"/>`);
export const skills = make(`<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z" fill="${YEL}" stroke="#c2561c"/>`);
export const locker = make(`<path d="M8 4h8l5 4-2.5 3L16 9.5V20H8V9.5L5.5 11 3 8z" fill="${TEAL}"/><path d="M8 4c0 2 1.8 3 4 3s4-1 4-3" fill="${TEAL_L}"/>`);
export const stamina = make(`<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="${RED}"/>`);
export const jump = make(`<path d="M12 4l-6 7h12z" fill="${TEAL}"/><path d="M12 12l-6 7h12z" fill="${TEAL_L}"/>`);
export const pause = make(`<rect x="6" y="5" width="4.5" height="14" rx="1.6" fill="${ORG}"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.6" fill="${ORG}"/>`);
export const sound = make(`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="${TEAL}"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" stroke="${TEAL}"/>`);
export const graphics = make(`<rect x="3" y="5" width="18" height="12" rx="3" fill="${TEAL_L}"/><path d="M9 21h6M12 17v4"/><path d="M12 7.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="${YEL}" stroke="#c2561c" stroke-width="1.2"/>`);
export const network = make(`<path d="M2.8 9.5a13 13 0 0 1 18.4 0M5.7 12.8a8.8 8.8 0 0 1 12.6 0M8.7 16a4.5 4.5 0 0 1 6.6 0" stroke="${TEAL}" stroke-width="2.2"/><circle cx="12" cy="19" r="1.8" fill="${ORG}"/>`);
export const edit = make(`<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8.5 18.5z" fill="${ORG_L}"/><path d="M14 6.5l3 3" stroke="${ORG}"/>`);
export const copy = make(`<rect x="8" y="8" width="12" height="13" rx="3" fill="${TEAL_L}"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>`);
export const check = make(`<circle cx="12" cy="12" r="9" fill="${GRN}"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2.4"/>`);
export const expand = make(`<rect x="4" y="4" width="16" height="16" rx="4" fill="${TEAL_L}"/><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" stroke="${TEAL}" stroke-width="2.2"/>`);
