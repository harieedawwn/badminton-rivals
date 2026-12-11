// The 6 looks (docs/DESIGN.md table). Identical skeleton; no names. Colours only + feature switches.
export const SKIN = '#f6d2b8', SKIN_DARK = '#9a6545';
export const LOOKS = [
  { skin: SKIN, hair: { style: 'spiky', color: '#1f2633' }, top: { kind: 'raglan', body: '#f7f8fa', sleeve: '#1f2b4a', band: '#f27a2a' },
    bottom: { kind: 'shorts', color: '#24304f' }, shoes: ['#f4f4f2', '#d9b98a'], sock: '#f4f4f2', headband: '#f27a2a', wrist: '#f27a2a' },
  { skin: SKIN, hair: { style: 'ponytail', color: '#8a5232', tie: '#f5c93a' }, top: { kind: 'polo', body: '#8ad9c0', collar: '#ffffff' },
    bottom: { kind: 'skirt', color: '#f6f7f8' }, shoes: ['#f4f7f6', '#9fe0cc'], sock: '#f4f7f6' },
  { skin: SKIN, hair: { style: 'short', color: '#6a4a32' }, top: { kind: 'polo', body: '#5fb3e6', collar: '#ffffff' },
    bottom: { kind: 'shorts', color: '#3b3f44' }, shoes: ['#f4f6f8', '#5b9fe0'], sock: '#f4f6f8', glasses: '#7a4a2a' },
  { skin: SKIN, hair: { style: 'bob', color: '#1f1f24' }, top: { kind: 'tank', body: '#f8f8f8', panel: '#d93a35' },
    bottom: { kind: 'shorts', color: '#1d1d22' }, shoes: ['#d93a35', '#f4f4f4'], sock: '#f4f4f4', cap: '#d93a35', wrist: '#d93a35' },
  { skin: SKIN_DARK, hair: { style: 'curly', color: '#1b1715' }, top: { kind: 'raglan', body: '#f2b632', sleeve: '#1a1a1c' },
    bottom: { kind: 'shorts', color: '#1d1d22' }, shoes: ['#1c1c1f', '#f2b632'], sock: '#1c1c1f' },
  { skin: SKIN, hair: { style: 'bun', color: '#2e2b55', clip: '#f08ab8' }, top: { kind: 'yoke', body: '#c7b3ea', yoke: '#ffffff' },
    bottom: { kind: 'skirt', color: '#d9dbe0' }, shoes: ['#f4f4f8', '#b9a4e0'], sock: '#f4f4f8' },
];
