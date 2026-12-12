// Toon shading for characters + props (docs/spec/upgrade2.md §1): MeshToonMaterial, 3-step gradientMap
// (0.55 / 0.8 / 1.0, NearestFilter), subtle fresnel rim, per-material tint (Robot skill).
// The light rig (one hemisphere + one directional key) lives in uniforms instead of scene lights, so the
// baked/unlit arena is untouched and every scene (game, viewer, locker) shades characters identically.
import * as THREE from 'three';

export const TOON = {
  keyDir: [-0.45, 0.8, 0.55],        // world direction TO the key light (upper-left, camera side)
  key: '#fff6ea', keyI: 0.62,
  sky: '#f2f7ff', ground: '#f1d9bd', hemiI: 0.44,
  rim: 0.15, rimColor: '#ffffff',
  steps: [0.55, 0.8, 1.0],
};

let ramp = null;
export function toonRamp() {
  if (ramp) return ramp;
  const d = new Uint8Array(TOON.steps.map((s) => Math.round(s * 255)));
  ramp = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false; ramp.needsUpdate = true;
  return ramp;
}

const shared = {
  uKeyDir: { value: new THREE.Vector3(...TOON.keyDir).normalize() },
  uKey: { value: new THREE.Color(TOON.key).multiplyScalar(TOON.keyI) },
  uSky: { value: new THREE.Color(TOON.sky).multiplyScalar(TOON.hemiI) },
  uGround: { value: new THREE.Color(TOON.ground).multiplyScalar(TOON.hemiI) },
  uRim: { value: new THREE.Color(TOON.rimColor).multiplyScalar(TOON.rim) },
};

const LIGHT = /* glsl */`
  vec3 tN = normalize( normal );
  vec3 tV = normalize( vViewPosition );
  vec3 tL = normalize( ( viewMatrix * vec4( uKeyDir, 0.0 ) ).xyz );
  vec3 tW = ( vec4( tN, 0.0 ) * viewMatrix ).xyz;                        // world normal
  float tD = dot( tN, tL ) * 0.5 + 0.5;
  float tStep = texture2D( gradientMap, vec2( tD, 0.0 ) ).r;
  vec3 tHemi = mix( uGround, uSky, tW.y * 0.5 + 0.5 );
  reflectedLight.directDiffuse = diffuseColor.rgb * ( uKey * tStep );
  reflectedLight.indirectDiffuse = diffuseColor.rgb * tHemi;
  float tF = pow( 1.0 - clamp( dot( tN, tV ), 0.0, 1.0 ), 3.0 );
  reflectedLight.directDiffuse += uRim * tF * smoothstep( 0.2, 0.7, tD );
`;

// opts: { vertexColors, color, tint: true → per-material uTint uniform (setTint) }
export function toonMaterial({ vertexColors = true, color = '#ffffff' } = {}) {
  const m = new THREE.MeshToonMaterial({ color, vertexColors, gradientMap: toonRamp() });
  const uTint = { value: new THREE.Vector4(1, 1, 1, 0) };
  m.userData.tint = uTint;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, { uTint });
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKeyDir, uKey, uSky, uGround, uRim;\nuniform vec4 uTint;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float tLum = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, uTint.rgb * ( 0.62 + 0.38 * tLum ), uTint.a );`)
      .replace('#include <lights_fragment_begin>', LIGHT)
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <lights_fragment_end>', '');
  };
  m.customProgramCacheKey = () => 'toon-rig-1';
  return m;
}
// tint: null → off; else lerp toward colour (linear) by amount
export function setToonTint(m, color, amount = 0.88) {
  const u = m.userData.tint.value;
  if (color == null) { u.w = 0; return; }
  const c = new THREE.Color(color); u.set(c.r, c.g, c.b, amount);
}

let propMat = null;
export const propMaterial = () => propMat || (propMat = toonMaterial());
