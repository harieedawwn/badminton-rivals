// Debug page: ?viewer=1 [&turn=0][&pose=idle|walk|run|brake|jump|hold|land|bend|drop|clear|drive|smash|serve][&p=0.45][&face=happy][&ruler=1][&look=0][&side=1: one look, front + back side by side, close]
// Six looks in a row, front row facing the camera, back row facing away; turntable by default.
import * as THREE from 'three';
import { createCharacter } from './index.js';
import { animate } from './animate.js';
import { createBlobShadows } from '../props.js';

const MARKS = [0.10, 0.276, 0.46, 0.678, 0.747, 0.90, 1.15];

// 90° joint test (P09 Done-when): right arm forward + elbow, left arm out + elbow, right hip + knee, left knee
function bend(J) {
  const q = Math.PI / 2;
  J.hips.position.y = 0.52; J.spine.rotation.set(0, 0, 0);
  J.shoulderR.rotation.set(q, 0, 0); J.elbowR.rotation.set(q, 0, 0);
  J.shoulderL.rotation.set(0, 0, -q); J.elbowL.rotation.set(q, 0, 0);
  J.legR.rotation.set(q, 0, 0); J.kneeR.rotation.set(-q, 0, 0); J.footR.rotation.set(0, 0, 0);
  J.legL.rotation.set(0, 0, 0); J.kneeL.rotation.set(-q, 0, 0); J.footL.rotation.set(0, 0, 0);
}

export function startViewer(stage, updaters, params) {
  const app = document.getElementById('app'); if (app) { app.style.width = '100vw'; app.style.height = '100dvh'; }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e8eef4');
  const turn = params.get('turn') !== '0', pose = params.get('pose') || 'idle', face = params.get('face') || 'normal';
  const fixedP = params.has('p') ? +params.get('p') : null;
  const yaw = (+params.get('yaw') || 0) * Math.PI / 180, only = params.has('look') ? +params.get('look') : null;
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  const rows = [], chars = [];
  const side = params.get('side') === '1' && only != null;
  const ROW_Y = side ? [0, 0] : [1.55, 0];
  for (let r = 0; r < 2; r++) {
    const g = new THREE.Group(); g.position.y = ROW_Y[r]; scene.add(g); rows.push(g);
    const list = only == null ? [0, 1, 2, 3, 4, 5] : [only];
    list.forEach((i, k) => {
      const c = createCharacter(i); c.setFace(face);
      c.root.position.x = side ? (r ? 0.45 : -0.45) : (k - (list.length - 1) / 2) * 0.82;
      c.root.rotation.y = (r === 0 ? Math.PI : 0) + yaw;
      g.add(c.root); chars.push(c);
    });
  }
  const shadows = createBlobShadows(12); scene.add(shadows);
  chars.forEach((c, i) => shadows.setShadow(i, c.root.position.x, 0, 0.7));
  if (params.get('ruler') === '1') {
    const m = new THREE.MeshBasicMaterial({ color: '#e0457b' });
    for (const y of ROW_Y) for (const h of MARKS) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.004), m); l.position.set(0, y + h, -0.6); scene.add(l);
    }
  }
  const fit = () => {
    const w = stage.renderer.domElement.clientWidth || innerWidth, h = stage.renderer.domElement.clientHeight || innerHeight;
    camera.aspect = w / h;
    const halfW = side ? 0.95 : (only == null ? 3.1 : 0.9), halfH = side ? 0.66 : 1.55 + 0.7, cy = side ? 0.6 : 1.0;
    const dist = Math.max(halfH / Math.tan(THREE.MathUtils.degToRad(11)), halfW / (Math.tan(THREE.MathUtils.degToRad(11)) * camera.aspect));
    camera.position.set(0, cy + (side ? 0.15 : 0), dist); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix();
  };
  stage.resize(); fit(); addEventListener('resize', fit);
  stage.scene = scene; stage.camera = camera;
  let t = 0;
  const POSES = { idle: {}, walk: { speed: 1.7 }, run: { speed: 4.3 }, brake: { speed: 3, brake: true }, jump: { jump: 'up', jumpPhase: 1 }, hold: { jump: 'hold' }, land: { jump: 'land', jumpPhase: 0.5 } };
  updaters.push((dt) => {
    t += dt;
    if (turn) rows.forEach((g, i) => { g.rotation.y = Math.sin(t * 0.6) * 0.5 * (i ? -1 : 1); });
    for (const c of chars) {
      const st = POSES[pose] ? { ...POSES[pose] } : pose === 'bend' ? {} : { swing: pose, phase: fixedP ?? (t * 0.6) % 1 };
      animate(c, st, t);
      if (pose === 'bend') bend(c.joints);
    }
  });
  window.__viewer = { chars, camera, scene };
}
