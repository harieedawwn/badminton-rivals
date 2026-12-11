// Renderer, camera framing (portrait column), lights.
import * as THREE from 'three';
import { CAMERA } from '../config.js';

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe9f2');
  scene.fog = new THREE.Fog('#e6eef5', 30, 70);

  const camera = new THREE.PerspectiveCamera(60, 9 / 16, 0.1, 120);
  const pitch = THREE.MathUtils.degToRad(CAMERA.pitchDeg);
  camera.position.set(0, CAMERA.height, CAMERA.z);
  camera.rotation.set(-pitch, 0, 0, 'YXZ');

  // Soft, bright indoor light: sky/ground fill + one warm key from the skylights.
  scene.add(new THREE.HemisphereLight('#eef6ff', '#e7c7a0', 1.55));
  const key = new THREE.DirectionalLight('#fff4e2', 1.9);
  key.position.set(-6, 18, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe6ff', 0.6);
  rim.position.set(8, 10, -14);
  scene.add(rim);

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // keep horizontal FOV fixed so the court width is identical on every phone
    const t = Math.tan(THREE.MathUtils.degToRad(CAMERA.hFov) / 2) / aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(t));
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  return { renderer, scene, camera, resize };
}
