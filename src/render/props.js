// Racket, shuttle (+ground dot) and blob shadows. Vertex-coloured (one solid colour per part), Toon-shaded.
import * as THREE from 'three';
import { propMaterial } from './toon.js';
import { SHUTTLE } from '../config.js';
import { part, sphere, merge } from './characters/kit.js';

const TEAL = '#2bb3c9', ORANGE = '#f2873a', GRIP = '#f7f7f5', STRING = '#dff4f6';

// Racket: grip along +y from y=0, head (frame ellipse in the x-y plane, face normal ±z). ~0.58 m long.
export function createRacketGeometry() {
  const P = [];
  part(P, new THREE.CylinderGeometry(0.019, 0.017, 0.17, 12), { at: [0, 0.085, 0], color: GRIP });
  part(P, sphere(0.021, 12, 8), { at: [0, 0, 0], scale: [1, 0.6, 1], color: GRIP });
  part(P, new THREE.CylinderGeometry(0.011, 0.016, 0.14, 10), { at: [0, 0.24, 0], color: ORANGE });          // throat/shaft
  const cy = 0.43, rx = 0.098, ry = 0.135;
  part(P, new THREE.TorusGeometry(1, 0.0125, 8, 36), { at: [0, cy, 0], scale: [rx, ry, 1], color: TEAL });   // frame
  for (const s of [-1, 1]) part(P, new THREE.CylinderGeometry(0.009, 0.011, 0.1, 8), { at: [s * 0.03, 0.3, 0], rot: [0, 0, -s * 0.3], color: TEAL });
  part(P, new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), { at: [0, 0.315, 0], rot: [Math.PI / 2, 0, 0], color: ORANGE });
  part(P, sphere(0.016, 8, 6), { at: [0, cy + ry, 0], color: ORANGE });                                       // top accent
  // string bed: sparse, slightly thick so it survives at 90 px tall
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.026, h = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2));
    if (h > 0.01) part(P, new THREE.CylinderGeometry(0.0045, 0.0045, h * 2, 5), { at: [x, cy, 0], color: STRING });
  }
  for (let i = -4; i <= 4; i++) {
    const y = i * 0.027, w = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2));
    if (w > 0.01) part(P, new THREE.CylinderGeometry(0.0045, 0.0045, w * 2, 5), { at: [0, cy + y, 0], rot: [0, 0, Math.PI / 2], color: STRING });
  }
  return merge(P);
}

// Shuttle model: cork leads (+y). Real size 0.085 m; drawn at SHUTTLE.visualScale.
function shuttleGeometry() {
  const P = [];
  part(P, sphere(0.0125, 14, 10), { at: [0, 0.03, 0], color: '#f6f1e6' });
  const prof = [new THREE.Vector2(0.012, 0.028), new THREE.Vector2(0.022, 0.0), new THREE.Vector2(0.034, -0.0425)];
  const sk = new THREE.LatheGeometry(prof, 16);
  const p = sk.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.05 * Math.cos(Math.atan2(z, x) * 16); p.setX(i, x * k); p.setZ(i, z * k); }
  sk.computeVertexNormals();
  part(P, sk, { color: '#ffffff' });
  part(P, new THREE.CylinderGeometry(0.0335, 0.036, 0.009, 16, 1, true), { at: [0, -0.0385, 0], color: '#d9342f' });
  return merge(P);
}
export function createShuttle() {
  const root = new THREE.Group(); root.name = 'shuttle';
  const body = new THREE.Mesh(shuttleGeometry(), propMaterial()); body.scale.setScalar(SHUTTLE.visualScale); root.add(body);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#16303a', transparent: true, opacity: 0.45, depthWrite: false }));
  dot.position.y = 0.006; dot.renderOrder = 1;
  const UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  return {
    root, body, dot,
    setPosition(x, y, z) { body.position.set(x, y, z); dot.position.set(x, 0.006, z); },
    orient(vx, vy, vz) { v.set(vx, vy, vz); if (v.lengthSq() > 1e-6) body.quaternion.setFromUnitVectors(UP, v.normalize()); },
  };
}

// Blob shadows: one InstancedMesh (1 draw call) sharing a radial texture.
let blobTex = null;
function getBlobTexture() {
  if (blobTex) return blobTex;
  if (typeof document === 'undefined') return (blobTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(20,40,50,0.55)'); gr.addColorStop(0.55, 'rgba(20,40,50,0.28)'); gr.addColorStop(1, 'rgba(20,40,50,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  blobTex = new THREE.CanvasTexture(c); blobTex.colorSpace = THREE.SRGBColorSpace;
  return blobTex;
}
export function createBlobShadows(max = 4) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: getBlobTexture(), transparent: true, depthWrite: false }), max);
  m.name = 'blobShadows'; m.renderOrder = 1; m.frustumCulled = false; m.count = 0;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  m.setShadow = (i, x, z, size = 0.8, h = 0) => {          // h = height above ground shrinks/fades via size
    const k = size / (1 + h * 0.6);
    M.compose(p.set(x, 0.008, z), q, s.set(k, 1, k)); m.setMatrixAt(i, M);
    if (i >= m.count) m.count = i + 1; m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
