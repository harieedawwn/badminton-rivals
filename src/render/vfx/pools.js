// Pooled, allocation-free VFX primitives: additive particles (1 draw call), ribbon trail (1), glow sprites.
import * as THREE from 'three';

let glow = null;
export function glowTexture() {
  if (glow) return glow;
  if (typeof document === 'undefined') return (glow = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace;
  return glow;
}

// Additive points; colour fades to black (= invisible when added). Dead particles are parked far below.
export function createParticles(max) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3);
  const vel = new Float32Array(max * 3), base = new Float32Array(max * 3), life = new Float32Array(max), span = new Float32Array(max);
  for (let i = 0; i < max; i++) pos[i * 3 + 1] = -50;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.PointsMaterial({ size: 0.3, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 5; pts.visible = false;
  let next = 0, alive = 0;
  return {
    obj: pts, max,
    emit(x, y, z, vx, vy, vz, t, r, g, b) {
      if (!max) return;
      const i = next; next = (next + 1) % max;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      base[i * 3] = r; base[i * 3 + 1] = g; base[i * 3 + 2] = b;
      if (life[i] <= 0) alive++;
      life[i] = t; span[i] = t;
    },
    update(dt, lift = 1.6) {
      if (!alive) { pts.visible = false; return; }
      pts.visible = true;
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        const k = i * 3;
        if (life[i] <= 0) { life[i] = 0; alive--; pos[k + 1] = -50; col[k] = col[k + 1] = col[k + 2] = 0; continue; }
        vel[k + 1] += lift * dt;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        const f = life[i] / span[i];
        col[k] = base[k] * f; col[k + 1] = base[k + 1] * f * f; col[k + 2] = base[k + 2] * f * f;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
  };
}

// Camera-facing ribbon behind a moving point. push() once per frame; colour fades along the tail.
export function createTrail(n = 22, width = 0.11) {
  const pos = new Float32Array(n * 2 * 3), col = new Float32Array(n * 2 * 3), hist = new Float32Array(n * 3);
  const idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false;
  let count = 0;
  const cr = [1, 1, 1];
  return {
    obj: mesh,
    reset() { count = 0; mesh.visible = false; },
    color(r, g, b) { cr[0] = r; cr[1] = g; cr[2] = b; },
    push(x, y, z, cam) {
      hist.copyWithin(3, 0, (n - 1) * 3);
      hist[0] = x; hist[1] = y; hist[2] = z;
      if (count < n) { for (let i = count; i < n; i++) { hist[i * 3] = x; hist[i * 3 + 1] = y; hist[i * 3 + 2] = z; } count = n; }
      for (let i = 0; i < n; i++) {
        const k = i * 3, j = Math.min(n - 1, i + 1) * 3, h = Math.max(0, i - 1) * 3;
        const dx = hist[h] - hist[j], dy = hist[h + 1] - hist[j + 1], dz = hist[h + 2] - hist[j + 2];
        const cx = cam.x - hist[k], cy = cam.y - hist[k + 1], cz = cam.z - hist[k + 2];
        let ox = dy * cz - dz * cy, oy = dz * cx - dx * cz, oz = dx * cy - dy * cx;
        const l = Math.hypot(ox, oy, oz) || 1, f = 1 - i / (n - 1), w = width * (0.25 + 0.75 * f) / l;
        ox *= w; oy *= w; oz *= w;
        pos[k * 2] = hist[k] + ox; pos[k * 2 + 1] = hist[k + 1] + oy; pos[k * 2 + 2] = hist[k + 2] + oz;
        pos[k * 2 + 3] = hist[k] - ox; pos[k * 2 + 4] = hist[k + 1] - oy; pos[k * 2 + 5] = hist[k + 2] - oz;
        const a = f * f;
        for (let s = 0; s < 6; s += 3) { col[k * 2 + s] = cr[0] * a; col[k * 2 + s + 1] = cr[1] * a; col[k * 2 + s + 2] = cr[2] * a; }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      mesh.visible = true;
    },
  };
}

export function glowSprite(color, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.visible = false; s.renderOrder = 6;
  return s;
}
