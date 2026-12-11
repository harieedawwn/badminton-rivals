import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { S, T } from '../src/strings.js';
import { migrate, defaults, load, save } from '../src/meta/save.js';
import { createProgress, statCost, earnXu, validName, skillPrice } from '../src/meta/progress.js';
import { registerProgressOverride } from '../src/meta/hooks.js';
import { SKILLS } from '../src/meta/catalog.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

describe('glossary (blueprint §2)', () => {
  const bp = fs.readFileSync(new URL('../docs/spec/blueprint_vi.md', import.meta.url), 'utf8').split('## 3.')[0];
  const terms = [...Object.values(S.menu).filter((x) => x !== 'Cài đặt'), ...Object.values(S.match), S.online.normal, S.online.noSkill, S.online.createRoom, S.online.joinRoom,
    S.online.matchmaking, ...['smash', 'jumpSmash', 'clear', 'drop', 'drive', 'save', 'out', 'net', 'switchServe', 'setPoint', 'matchPoint'].map((k) => S.callout[k]), S.currency];
  for (const t of terms) it(`"${t}" is in the locked glossary`, () => expect(bp).toContain('`' + t + '`'));
  it('skill names match blueprint §5', () => {
    const b5 = fs.readFileSync(new URL('../docs/spec/blueprint_vi.md', import.meta.url), 'utf8');
    for (const k of Object.values(T.skillNames)) expect(b5).toContain('**' + k + '**');
    expect(Object.keys(T.skillNames).sort()).toEqual(SKILLS.map((s) => s.id).sort());
  });
});

describe('save', () => {
  it('migrates empty/garbage to defaults and keeps invariants', () => {
    expect(migrate(null)).toEqual(defaults());
    const s = migrate({ v: 1, xu: -5, looks: [], skills: ['robot'], skill: 'wind', look: 3 });
    expect(s.xu).toBe(0); expect(s.looks).toEqual([0]); expect(s.look).toBe(0); expect(s.skill).toBe('robot');
  });
  it('round-trips and falls back to memory when storage throws', () => {
    const st = mem(); const d = defaults(); d.name = 'Nguyễn Thị Ánh Tuyết'; save(d, st);
    expect(load(st).name).toBe(d.name);
    const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(save(d, bad)).toBe(false); expect(load(bad).name).toBe(d.name);
  });
});

describe('economy', () => {
  it('stat cost 40 × 1.35^lv', () => { expect(statCost(0)).toBe(40); expect(statCost(5)).toBe(Math.round(40 * 1.35 ** 5)); });
  it('earnings: win 60 / loss 20 / +2 per point, bot multipliers, practice 0', () => {
    expect(earnXu({ won: true, pointsWon: 11, level: 'Trung bình' })).toBe(82);
    expect(earnXu({ won: false, pointsWon: 5, level: 'Dễ' })).toBe(15);
    expect(earnXu({ won: true, pointsWon: 0, level: 'Cao thủ' })).toBe(90);
    expect(earnXu({ won: true, pointsWon: 9, practice: true })).toBe(0);
  });
  it('prices: skills by tier, starter free', () => {
    expect([skillPrice('wind'), skillPrice('robot'), skillPrice('flash'), skillPrice('fire'), skillPrice('void')]).toEqual([0, 250, 600, 1400, 3500]);
  });
  it('purchases deduct Xu, respect max and affordability, selection needs ownership', () => {
    const p = createProgress(mem()); p.raw.xu = 100;
    expect(p.buyStat('power')).toBe(true); expect(p.raw.xu).toBe(60); expect(p.raw.stats.power).toBe(1);
    expect(p.buySkill('robot')).toBe(false); expect(p.buyLook(1)).toBe(false);
    expect(p.selectLook(1)).toBe(false); expect(p.selectSkill('robot')).toBe(false);
    p.raw.xu = 9999; expect(p.buyLook(1)).toBe(true); expect(p.selectLook(1)).toBe(true);
    for (let i = 0; i < 20; i++) p.buyStat('speed'); expect(p.raw.stats.speed).toBe(10);
  });
  it('names: 2–16 chars, diacritics ok', () => {
    expect(validName(' Ánh ')).toBe('Ánh'); expect(validName('A')).toBeNull(); expect(validName('x'.repeat(17))).toBeNull(); expect(validName('Đặng Thị Hương')).toBe('Đặng Thị Hương');
  });
  it('overrides change getEffective only, never the real save', () => {
    const p = createProgress(mem());
    registerProgressOverride((e) => ({ ...e, xu: 999999 }));
    expect(p.getEffective().xu).toBe(999999); expect(p.raw.xu).toBe(0);
  });
});
