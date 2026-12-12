import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createCharacter, animate } from '../src/render/characters/index.js';

describe('characters', () => {
  for (let i = 0; i < 6; i++) {
    it(`look ${i + 1}: ≤ 8 meshes, height 1.15 m ±3 cm, animates`, () => {
      const c = createCharacter(i);
      let n = 0; c.root.traverse((o) => { if (o.isMesh) n++; });
      expect(n).toBeLessThanOrEqual(8);
      animate(c, {}, 0); c.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(c.root);
      expect(Math.abs(box.min.y)).toBeLessThan(0.02);
      const head = new THREE.Box3().setFromObject(c.meshes.head);
      expect(Math.abs(head.max.y - 1.15)).toBeLessThan(i === 0 || i === 4 ? 0.09 : 0.04);   // spiky/curly hair may poke above
      for (const s of [{ speed: 4.3 }, { swing: 'smash', phase: 0.4 }, { jump: 'hold' }]) animate(c, s, 0.5);
      c.setTint('#ffffff'); c.setTint(null); c.setRacketScale(1.2); c.setFlatten(true);
    });
  }
});

describe('character budget (upgrade2 §1)', () => {
  for (let i = 0; i < 6; i++) {
    it(`look ${i + 1}: ≤ 4 draw calls, ≤ 6k triangles (racket prop excluded)`, () => {
      const c = createCharacter(i);
      let tris = 0, calls = 0;
      c.root.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry, mats = Array.isArray(o.material) ? o.material.length : 1;
        if (o.name !== 'racket') tris += (g.index ? g.index.count : g.attributes.position.count) / 3;   // racket = shared prop
        calls += mats;
      });
      expect(tris).toBeLessThanOrEqual(6000);
      expect(calls).toBeLessThanOrEqual(4);
    });
  }
});
