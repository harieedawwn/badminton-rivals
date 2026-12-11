// One soft studio matcap (256² canvas, generated at boot) shared by every character/prop.
import * as THREE from 'three';

let tex = null, mat = null;
export function getMatcap() {
  if (tex) return tex;
  if (typeof document === 'undefined') {            // node (tests): flat fallback
    tex = new THREE.DataTexture(new Uint8Array([235, 235, 235, 255]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  // base: soft top-left key, mid-tone body, gentle cool-warm bounce at the bottom-right
  let gr = g.createRadialGradient(N * 0.36, N * 0.3, N * 0.02, N * 0.5, N * 0.5, N * 0.62);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#f3f1ee'); gr.addColorStop(0.75, '#cfcdd2'); gr.addColorStop(1, '#a9aab5');
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  gr = g.createRadialGradient(N * 0.72, N * 0.86, 0, N * 0.72, N * 0.86, N * 0.3);
  gr.addColorStop(0, 'rgba(255,226,196,0.55)'); gr.addColorStop(1, 'rgba(255,226,196,0)');
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  gr = g.createRadialGradient(N * 0.86, N * 0.3, 0, N * 0.86, N * 0.3, N * 0.18);   // thin cool rim
  gr.addColorStop(0, 'rgba(214,232,255,0.5)'); gr.addColorStop(1, 'rgba(214,232,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shared vertex-coloured matcap material (no lights).
export function matcapMaterial() {
  return mat || (mat = new THREE.MeshMatcapMaterial({ matcap: getMatcap(), vertexColors: true }));
}
