// Shared inline SVG icons. `lock` is the single lock used by locked skills, looks and `Ghép trận`.
const svg = (p, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const lock = (cls) => svg('<rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" stroke="none"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', `lock ${cls || ''}`);
export const gear = (cls) => svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/>', cls);
export const back = (cls) => svg('<path d="M15 5l-7 7 7 7"/>', cls);
export const coin = (cls) => svg('<circle cx="12" cy="12" r="9" fill="#f5c93a" stroke="#c2561c"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" stroke="#c2561c" stroke-width="1.8"/>', `coin ${cls || ''}`);
