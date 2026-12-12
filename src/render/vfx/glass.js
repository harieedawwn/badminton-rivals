// `Đầu xạ Chú pháp` pieces: chevron chain (one merged extruded mesh), thin glass pane (fresnel + rim), shards.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const BLUE = '#5ab8ff';

// 5 chevrons pointing −Z, lying flat, spaced along −Z from the origin.
export function chevronChain() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.17); s.lineTo(0.2, -0.03); s.lineTo(0.13, -0.08); s.lineTo(0, 0.05); s.lineTo(-0.13, -0.08); s.lineTo(-0.2, -0.03); s.closePath();
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.55 - i * 0.3);
    const c = new Float32Array(g.attributes.position.count * 3).fill(1 - i * 0.13);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    parts.push(g);
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color: BLUE, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.visible = false; mesh.renderOrder = 5;
  return mesh;
}

// Thin blue glass slab (reference/vfx_frozen_2d_glass_pane.jpg): pale tint, bright edges, fresnel.
export function glassPane() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uA: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        float fr = pow(1.0 - abs(dot(vN, vV)), 2.0);
        vec2 e = min(vUv, 1.0 - vUv); float edge = 1.0 - smoothstep(0.0, 0.035, min(e.x, e.y));
        float sheen = smoothstep(0.55, 0.0, abs(vUv.x - vUv.y * 0.6 - 0.15)) * 0.12;
        vec3 col = mix(vec3(0.80, 0.91, 0.97), vec3(0.93, 0.98, 1.0), edge + sheen);
        gl_FragColor = vec4(col, (0.22 + 0.45 * fr + 0.5 * edge + sheen) * uA);
      }`,
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.06), mat);
  m.visible = false; m.renderOrder = 4;
  return m;
}

// Shatter: one InstancedMesh of small triangles, pooled.
export function createShards(n = 26) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.09, 0, -0.06, -0.05, 0, 0.07, -0.04, 0]), 3));
  const m = new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial({ color: '#d6efff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), n);
  m.visible = false; m.frustumCulled = false; m.renderOrder = 6;
  const P = new Float32Array(n * 3), V = new Float32Array(n * 3), R = new Float32Array(n * 3);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let t = 0;
  const DUR = 0.7;
  return {
    obj: m,
    burst(x, z, rnd) {
      for (let i = 0; i < n; i++) {
        P[i * 3] = x + (rnd() - 0.5) * 0.8; P[i * 3 + 1] = 0.1 + rnd() * 1.4; P[i * 3 + 2] = z + (rnd() - 0.5) * 0.08;
        V[i * 3] = (P[i * 3] - x) * 3.2; V[i * 3 + 1] = 1 + rnd() * 2.2; V[i * 3 + 2] = (rnd() - 0.5) * 2.5;
        R[i * 3] = rnd() * 6; R[i * 3 + 1] = rnd() * 6; R[i * 3 + 2] = rnd() * 6;
      }
      t = DUR; m.visible = true;
    },
    update(dt) {
      if (t <= 0) return;
      t -= dt;
      if (t <= 0) { m.visible = false; return; }
      const k = t / DUR;
      for (let i = 0; i < n; i++) {
        V[i * 3 + 1] -= 9 * dt;
        P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] = Math.max(0.01, P[i * 3 + 1] + V[i * 3 + 1] * dt); P[i * 3 + 2] += V[i * 3 + 2] * dt;
        e.set(R[i * 3] * (1 - k) * 3, R[i * 3 + 1] * (1 - k) * 3, R[i * 3 + 2]);
        M.compose(p.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), q.setFromEuler(e), s.setScalar(0.4 + 0.6 * k)); m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
